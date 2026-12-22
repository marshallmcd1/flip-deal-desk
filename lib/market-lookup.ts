import { inflateRawSync } from "node:zlib";
import { getHousingStats } from "@/lib/housing-stats";
import { marketsData, type MarketCity } from "@/lib/markets";
import type { MarketLookupResult } from "@/lib/market-lookup-types";
import { STATE_FIPS, STATE_NAMES, stateAbbrFromName } from "@/lib/states";

export type { MarketLookupResult };

type PlaceRecord = {
  stateAbbr: string;
  geoid: string;
  name: string;
  basename: string;
  displayName: string;
};

type AcsValues = {
  medianHomeValue: number;
  housingUnits: number;
  medianHouseholdIncome: number;
  geographyName: string;
  source: string;
  year: string;
};

const PLACE_SUFFIX =
  /\s+(city|town|village|borough|municipality|city and borough|CDP|comunidad|zona urbana)$/i;

let placesPromise: Promise<PlaceRecord[]> | null = null;
const acsCache = new Map<string, AcsValues>();

export async function lookupMarket(query: string): Promise<MarketLookupResult> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new LookupError("Enter a US city, town, or 5-digit ZIP code.", 400);
  }

  const zipMatch = trimmed.match(/^(\d{5})$/);
  if (zipMatch) {
    return lookupZip(trimmed, zipMatch[1]);
  }

  const parsed = parseCityQuery(trimmed);
  const published = matchPublishedMetro(parsed.city, parsed.stateAbbr);
  const place = await resolvePlace(parsed.city, parsed.stateAbbr);
  if (!place) {
    throw new LookupError(
      parsed.stateAbbr
        ? `Could not resolve ${parsed.city}, ${parsed.stateAbbr} to a Census place.`
        : `Could not resolve "${trimmed}". Add a state, like Manitowoc, WI.`,
      404,
    );
  }

  const census = await fetchPlaceAcs(place);
  return buildResult({
    query: trimmed,
    published,
    city: place.displayName,
    stateAbbr: place.stateAbbr,
    zip: null,
    census,
    geographyType: "place",
    placeGeoid: place.geoid,
  });
}

async function lookupZip(query: string, zip: string): Promise<MarketLookupResult> {
  const zipPlace = await resolveZip(zip);
  const published = matchPublishedMetro(zipPlace.city, zipPlace.stateAbbr);
  const census = await fetchZctaAcs(zip, zipPlace);
  return buildResult({
    query,
    published,
    city: zipPlace.city,
    stateAbbr: zipPlace.stateAbbr,
    zip,
    census,
    geographyType: "zcta",
    placeGeoid: null,
  });
}

async function buildResult(input: {
  query: string;
  published: MarketCity | null;
  city: string;
  stateAbbr: string;
  zip: string | null;
  census: AcsValues;
  geographyType: "place" | "zcta";
  placeGeoid: string | null;
}): Promise<MarketLookupResult> {
  const stateName = STATE_NAMES[input.stateAbbr] || input.stateAbbr;
  const stateRow = marketsData.states.find((row) => row.state === stateName);
  const national = marketsData.nationalBenchmark;

  let benchmark: MarketLookupResult["attom"];
  if (input.published?.grossRoiPct != null) {
    benchmark = {
      roiPct: input.published.grossRoiPct,
      benchmark: "metro",
      label: `${input.published.metroName} ATTOM ${input.published.reportPeriod} published gross ROI`,
      reportPeriod: input.published.reportPeriod,
      publishedGrossProfit: input.published.grossProfit,
      sourceUrl: input.published.sourceUrl,
    };
  } else if (stateRow) {
    benchmark = {
      roiPct: stateRow.grossRoiPct,
      benchmark: "state",
      label: `${stateRow.state} ATTOM ${stateRow.reportPeriod} gross ROI`,
      reportPeriod: stateRow.reportPeriod,
      publishedGrossProfit: stateRow.grossProfit,
      sourceUrl: stateRow.sourceUrl,
    };
  } else {
    benchmark = {
      roiPct: national.grossRoiPct,
      benchmark: "us",
      label: `US ATTOM ${national.reportPeriod} gross ROI`,
      reportPeriod: national.reportPeriod,
      publishedGrossProfit: national.grossProfit,
      sourceUrl: national.sourceUrl,
    };
  }

  const estimatedGrossFlipSpread = Math.round(
    input.census.medianHomeValue * (benchmark.roiPct / 100),
  );

  const slug = `${slugify(input.city)}-${input.stateAbbr.toLowerCase()}`;
  const housingStats = await getHousingStats({
    city: input.city,
    stateAbbr: input.stateAbbr,
    zip: input.zip,
    placeGeoid: input.placeGeoid,
  });
  return {
    query: input.query,
    matchedPublishedMetro: Boolean(input.published),
    publishedMetro: input.published,
    city: input.city,
    state: stateName,
    stateAbbr: input.stateAbbr,
    zip: input.zip,
    census: {
      ...input.census,
      geographyType: input.geographyType,
    },
    attom: benchmark,
    estimatedGrossFlipSpread,
    estimateLabel:
      benchmark.benchmark === "metro"
        ? `Estimated from US Census median home value × published metro ATTOM ${benchmark.reportPeriod} ROI`
        : `Estimated from US Census median home value × ${
            benchmark.benchmark === "state" ? "State" : "US"
          } ATTOM ${benchmark.reportPeriod} ROI`,
    vsUsAveragePct: Number((benchmark.roiPct - national.grossRoiPct).toFixed(1)),
    zillowUrl: input.zip
      ? `https://www.zillow.com/homes/for_sale/${input.zip}_rb/`
      : `https://www.zillow.com/homes/for_sale/${slug}_rb/`,
    redfinUrl: input.zip
      ? `https://www.redfin.com/zipcode/${input.zip}`
      : `https://www.redfin.com/search?q=${encodeURIComponent(`${input.city}, ${input.stateAbbr}`)}`,
    housingStats,
    placeGeoid: input.placeGeoid,
  };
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

function matchPublishedMetro(city: string, stateAbbr: string | null) {
  const needle = normalizePlace(city);
  const matches = marketsData.cities.filter((metro) => {
    const cityMatch = normalizePlace(metro.city) === needle;
    const stateMatch = !stateAbbr || metro.state === stateAbbr;
    return cityMatch && stateMatch;
  });
  if (matches.length === 1) return matches[0];
  if (matches.length > 1 && stateAbbr) {
    return matches.find((metro) => metro.state === stateAbbr) ?? matches[0];
  }
  return matches[0] ?? null;
}

async function resolvePlace(city: string, stateAbbr: string | null) {
  const places = await loadPlaces();
  const needle = normalizePlace(city);
  const matches = places.filter((place) => {
    const nameMatch =
      place.basename === needle ||
      normalizePlace(place.name) === needle;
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

async function resolveZip(zip: string) {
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
    }>;
  };
  const place = data.places?.[0];
  if (!place) {
    throw new LookupError(`ZIP ${zip} was not found.`, 404);
  }
  return {
    city: place["place name"],
    stateAbbr: place["state abbreviation"],
  };
}

async function fetchPlaceAcs(place: PlaceRecord): Promise<AcsValues> {
  const cacheKey = `place:${place.geoid}`;
  const cached = acsCache.get(cacheKey);
  if (cached) return cached;

  const official = await fetchOfficialAcs({
    forClause: `place:${place.geoid.slice(2)}`,
    inClause: `state:${place.geoid.slice(0, 2)}`,
  });
  const values =
    official ??
    (await fetchReporterAcs(`16000US${place.geoid}`, place.name)) ??
    (await fetchSummaryAcs(`1600000US${place.geoid}`, place.name));
  if (!values) {
    throw new LookupError(`Census ACS data was unavailable for ${place.name}.`, 502);
  }
  acsCache.set(cacheKey, values);
  return values;
}

async function fetchZctaAcs(
  zip: string,
  zipPlace: { city: string; stateAbbr: string },
): Promise<AcsValues> {
  const cacheKey = `zcta:${zip}`;
  const cached = acsCache.get(cacheKey);
  if (cached) return cached;

  const official = await fetchOfficialAcs({
    forClause: `zip code tabulation area:${zip}`,
  });
  const values =
    official ??
    (await fetchReporterAcs(`86000US${zip}`, `${zipPlace.city}, ${zipPlace.stateAbbr} ${zip}`)) ??
    (await fetchSummaryAcs(`860Z200US${zip}`, `${zipPlace.city}, ${zipPlace.stateAbbr} ${zip}`));
  if (!values) {
    throw new LookupError(`Census ACS data was unavailable for ZIP ${zip}.`, 502);
  }
  acsCache.set(cacheKey, values);
  return values;
}

async function fetchOfficialAcs(geo: { forClause: string; inClause?: string }) {
  const key = process.env.CENSUS_API_KEY;
  const years = ["2024", "2023"];
  for (const year of years) {
    const params = new URLSearchParams({
      get: "NAME,B25077_001E,B25001_001E,B19013_001E",
      for: geo.forClause,
    });
    if (geo.inClause) params.set("in", geo.inClause);
    if (key) params.set("key", key);
    try {
      const response = await fetch(
        `https://api.census.gov/data/${year}/acs/acs5?${params.toString()}`,
        { redirect: "manual", cache: "no-store" },
      );
      if (!response.ok) continue;
      const rows = (await response.json()) as string[][];
      if (!Array.isArray(rows) || rows.length < 2) continue;
      const header = rows[0];
      const row = rows[1];
      const value = (name: string) => Number(row[header.indexOf(name)]);
      const medianHomeValue = value("B25077_001E");
      const housingUnits = value("B25001_001E");
      const medianHouseholdIncome = value("B19013_001E");
      if (![medianHomeValue, housingUnits, medianHouseholdIncome].every(isCensusNumber)) {
        continue;
      }
      return {
        medianHomeValue,
        housingUnits,
        medianHouseholdIncome,
        geographyName: row[header.indexOf("NAME")],
        source: `US Census Bureau ACS ${year} 5-Year API`,
        year: `${year} ACS 5-year`,
      } satisfies AcsValues;
    } catch {
      // Fall through to the next year or keyless Census source.
    }
  }
  return null;
}

async function fetchReporterAcs(geoId: string, fallbackName: string) {
  try {
    const response = await fetch(
      `https://api.censusreporter.org/1.0/data/show/acs2024_5yr?table_ids=B25077,B25001,B19013&geo_ids=${geoId}`,
      { cache: "force-cache" },
    );
    if (!response.ok) return null;
    const data = (await response.json()) as {
      data?: Record<
        string,
        Record<string, { estimate?: Record<string, number> }>
      >;
      geography?: Record<string, { name?: string }>;
      release?: { name?: string };
    };
    const row = data.data?.[geoId];
    if (!row) return null;
    const medianHomeValue = Number(row.B25077?.estimate?.B25077001);
    const housingUnits = Number(row.B25001?.estimate?.B25001001);
    const medianHouseholdIncome = Number(row.B19013?.estimate?.B19013001);
    if (![medianHomeValue, housingUnits, medianHouseholdIncome].every(isCensusNumber)) {
      return null;
    }
    return {
      medianHomeValue,
      housingUnits,
      medianHouseholdIncome,
      geographyName: data.geography?.[geoId]?.name || fallbackName,
      source:
        "US Census Bureau ACS 2024 5-Year tables B25077, B25001, B19013 (Census Data API requires a key; values retrieved from the public ACS 5-year release)",
      year: data.release?.name || "ACS 2024 5-year",
    } satisfies AcsValues;
  } catch {
    return null;
  }
}

let summaryCache: Promise<Map<string, { home: number; units: number; income: number }>> | null =
  null;

async function fetchSummaryAcs(geoId: string, geographyName: string) {
  try {
    if (!summaryCache) summaryCache = loadSummaryTables();
    const table = await summaryCache;
    const row = table.get(geoId);
    if (!row) return null;
    if (![row.home, row.units, row.income].every(isCensusNumber)) return null;
    return {
      medianHomeValue: row.home,
      housingUnits: row.units,
      medianHouseholdIncome: row.income,
      geographyName,
      source: "US Census Bureau ACS 2024 5-Year table-based summary file",
      year: "ACS 2024 5-year",
    } satisfies AcsValues;
  } catch {
    summaryCache = null;
    return null;
  }
}

async function loadSummaryTables() {
  const [homes, units, income] = await Promise.all([
    fetchSummaryColumn("b25077"),
    fetchSummaryColumn("b25001"),
    fetchSummaryColumn("b19013"),
  ]);
  const merged = new Map<string, { home: number; units: number; income: number }>();
  for (const [geoId, home] of homes) {
    const unit = units.get(geoId);
    const inc = income.get(geoId);
    if (unit == null || inc == null) continue;
    merged.set(geoId, { home, units: unit, income: inc });
  }
  return merged;
}

async function fetchSummaryColumn(table: string) {
  const url = `https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/acsdt5y2024-${table}.dat`;
  const response = await fetch(url, { cache: "force-cache" });
  if (!response.ok) {
    throw new Error(`Could not download ACS summary table ${table}`);
  }
  const text = await response.text();
  const map = new Map<string, number>();
  const lines = text.split(/\r?\n/);
  for (let i = 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line) continue;
    const [geoId, estimate] = line.split("|");
    const value = Number(estimate);
    if (geoId && isCensusNumber(value)) map.set(geoId, value);
  }
  return map;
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
  const places: PlaceRecord[] = [];
  for (const line of lines.slice(1)) {
    const cols = line.split("\t").map((col) => col.trim());
    const stateAbbr = cols[0];
    const geoid = cols[1];
    const name = cols[3];
    if (!stateAbbr || !geoid || !name || !STATE_FIPS[stateAbbr]) continue;
    places.push({
      stateAbbr,
      geoid,
      name,
      basename: normalizePlace(name),
      displayName: name.replace(PLACE_SUFFIX, "").trim(),
    });
  }
  return places;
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

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function isCensusNumber(value: number) {
  return Number.isFinite(value) && value > 0;
}

export class LookupError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
