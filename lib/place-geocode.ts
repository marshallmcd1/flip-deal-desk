import { inflateRawSync } from "node:zlib";
import { LookupError } from "@/lib/market-lookup";
import { STATE_FIPS, STATE_NAMES, stateAbbrFromName } from "@/lib/states";

export type GeocodedPlace = {
  query: string;
  city: string;
  stateAbbr: string;
  stateName: string;
  zip: string | null;
  lat: number;
  lon: number;
  source: string;
};

type PlacePoint = {
  stateAbbr: string;
  name: string;
  basename: string;
  displayName: string;
  lat: number;
  lon: number;
};

const PLACE_SUFFIX =
  /\s+(city|town|village|borough|municipality|city and borough|CDP|comunidad|zona urbana)$/i;
const USER_AGENT = "StartUpHouses/1.0 (local contractor lookup)";

let placesPromise: Promise<PlacePoint[]> | null = null;

export async function geocodeUsQuery(query: string): Promise<GeocodedPlace> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new LookupError("Enter a US city, town, or 5-digit ZIP code.", 400);
  }

  const zipMatch = trimmed.match(/^(\d{5})$/);
  if (zipMatch) return geocodeZip(trimmed, zipMatch[1]);

  const parsed = parseCityQuery(trimmed);
  const place = await resolvePlacePoint(parsed.city, parsed.stateAbbr);
  if (place) {
    return {
      query: trimmed,
      city: place.displayName,
      stateAbbr: place.stateAbbr,
      stateName: STATE_NAMES[place.stateAbbr] || place.stateAbbr,
      zip: null,
      lat: place.lat,
      lon: place.lon,
      source: "US Census Bureau 2024 Gazetteer place internal point",
    };
  }

  const nominatim = await geocodeNominatim(
    parsed.stateAbbr ? `${parsed.city}, ${parsed.stateAbbr}` : parsed.city,
  );
  if (nominatim) return { ...nominatim, query: trimmed };

  throw new LookupError(
    parsed.stateAbbr
      ? `Could not resolve ${parsed.city}, ${parsed.stateAbbr}.`
      : `Could not resolve "${trimmed}". Add a state, like Manitowoc, WI.`,
    404,
  );
}

async function geocodeZip(query: string, zip: string): Promise<GeocodedPlace> {
  const response = await fetch(`https://api.zippopotam.us/us/${zip}`, {
    headers: { Accept: "application/json" },
    cache: "force-cache",
  });
  if (!response.ok) {
    throw new LookupError(`ZIP ${zip} was not found.`, 404);
  }
  const data = (await response.json()) as {
    places?: Array<{
      "place name": string;
      "state abbreviation": string;
      latitude: string;
      longitude: string;
    }>;
  };
  const place = data.places?.[0];
  const lat = Number(place?.latitude);
  const lon = Number(place?.longitude);
  if (!place || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new LookupError(`ZIP ${zip} was not found.`, 404);
  }
  return {
    query,
    city: place["place name"],
    stateAbbr: place["state abbreviation"],
    stateName: STATE_NAMES[place["state abbreviation"]] || place["state abbreviation"],
    zip,
    lat,
    lon,
    source: "Zippopotam.us ZIP centroid",
  };
}

async function resolvePlacePoint(city: string, stateAbbr: string | null) {
  const places = await loadPlaces();
  const needle = normalizePlace(city);
  const matches = places.filter((place) => {
    const nameMatch =
      place.basename === needle || normalizePlace(place.name) === needle;
    const stateMatch = !stateAbbr || place.stateAbbr === stateAbbr;
    return nameMatch && stateMatch;
  });
  if (matches.length === 1) return matches[0];
  if (matches.length > 1) {
    const cities = matches.filter((place) => / city$/i.test(place.name));
    if (cities.length === 1) return cities[0];
    if (!stateAbbr) {
      throw new LookupError(
        `"${city}" matches more than one Census place. Add a state, like ${city}, ${matches[0].stateAbbr}.`,
        409,
      );
    }
    return cities[0] ?? matches[0];
  }
  return null;
}

async function geocodeNominatim(query: string): Promise<Omit<GeocodedPlace, "query"> | null> {
  try {
    const params = new URLSearchParams({
      q: query,
      format: "jsonv2",
      addressdetails: "1",
      countrycodes: "us",
      limit: "1",
    });
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?${params.toString()}`,
      {
        headers: { Accept: "application/json", "User-Agent": USER_AGENT },
        cache: "force-cache",
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!response.ok) return null;
    const rows = (await response.json()) as Array<{
      lat: string;
      lon: string;
      address?: {
        city?: string;
        town?: string;
        village?: string;
        state?: string;
      };
    }>;
    const row = rows[0];
    const lat = Number(row?.lat);
    const lon = Number(row?.lon);
    const stateAbbr = stateAbbrFromName(row?.address?.state || "");
    const city =
      row?.address?.city || row?.address?.town || row?.address?.village || null;
    if (!row || !city || !stateAbbr || !Number.isFinite(lat) || !Number.isFinite(lon)) {
      return null;
    }
    return {
      city,
      stateAbbr,
      stateName: STATE_NAMES[stateAbbr] || stateAbbr,
      zip: null,
      lat,
      lon,
      source: "OpenStreetMap Nominatim",
    };
  } catch {
    return null;
  }
}

async function loadPlaces() {
  if (!placesPromise) {
    placesPromise = downloadPlaces().catch((error) => {
      placesPromise = null;
      throw error;
    });
  }
  return placesPromise;
}

async function downloadPlaces() {
  const response = await fetch(
    "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_place_national.zip",
    { cache: "force-cache" },
  );
  if (!response.ok) {
    throw new LookupError("Could not load the Census place gazetteer.", 502);
  }
  const zip = Buffer.from(await response.arrayBuffer());
  const text = unzipFirstFile(zip);
  const lines = text.split(/\r?\n/).filter(Boolean);
  const places: PlacePoint[] = [];
  for (const line of lines.slice(1)) {
    const cols = line.split("\t").map((col) => col.trim());
    const stateAbbr = cols[0];
    const name = cols[3];
    const lat = Number(cols[10]);
    const lon = Number(cols[11]);
    if (!stateAbbr || !name || !STATE_FIPS[stateAbbr]) continue;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    places.push({
      stateAbbr,
      name,
      basename: normalizePlace(name),
      displayName: name.replace(PLACE_SUFFIX, "").trim(),
      lat,
      lon,
    });
  }
  return places;
}

function parseCityQuery(query: string) {
  const parts = query.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const stateAbbr = stateAbbrFromName(parts[parts.length - 1]);
    return { city: parts.slice(0, -1).join(", "), stateAbbr };
  }
  const tokens = query.trim().split(/\s+/);
  const maybeState = tokens[tokens.length - 1];
  const stateAbbr = stateAbbrFromName(maybeState);
  if (stateAbbr && tokens.length > 1) {
    return { city: tokens.slice(0, -1).join(" "), stateAbbr };
  }
  return { city: query.trim(), stateAbbr: null as string | null };
}

function unzipFirstFile(buffer: Buffer) {
  if (buffer.readUInt32LE(0) !== 0x04034b50) {
    throw new Error("Unexpected gazetteer archive");
  }
  const method = buffer.readUInt16LE(8);
  const compressedSize = buffer.readUInt32LE(18);
  const nameLength = buffer.readUInt16LE(26);
  const extraLength = buffer.readUInt16LE(28);
  const start = 30 + nameLength + extraLength;
  const compressed = buffer.subarray(start, start + compressedSize);
  if (method === 0) return compressed.toString("utf8");
  if (method === 8) return inflateRawSync(compressed).toString("utf8");
  throw new Error("Unsupported gazetteer compression");
}

function normalizePlace(value: string) {
  return value
    .toLowerCase()
    .replace(PLACE_SUFFIX, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
