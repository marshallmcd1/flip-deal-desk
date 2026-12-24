import type {
  ContractorListing,
  ContractorLookupResult,
  ContractorTrade,
} from "@/lib/contractors-types";
import { LookupError } from "@/lib/market-lookup";
import { geocodeUsQuery, type GeocodedPlace } from "@/lib/place-geocode";

export type { ContractorLookupResult, ContractorTrade };

const RADIUS_KM = 25;
const USER_AGENT = "StartUpHouses/1.0 (local contractor lookup)";
const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

const CRAFTS = new Set([
  "carpenter",
  "electrician",
  "plumber",
  "roofer",
  "hvac",
  "painter",
  "tiler",
  "floorer",
  "builder",
  "general_contractor",
]);
const SHOPS = new Set([
  "hardware",
  "doityourself",
  "trade",
  "building_materials",
  "paint",
  "flooring",
  "kitchen",
]);
const OFFICES = new Set(["construction_company", "architect"]);

const TRADE_LABELS: Record<string, string> = {
  carpenter: "Carpenter",
  electrician: "Electrician",
  plumber: "Plumber",
  roofer: "Roofer",
  hvac: "HVAC",
  painter: "Painter",
  tiler: "Tile",
  floorer: "Flooring",
  builder: "Builder",
  general_contractor: "General contractor",
  hardware: "Hardware store",
  doityourself: "Home improvement store",
  trade: "Trade supplier",
  building_materials: "Building materials",
  paint: "Paint store",
  flooring: "Flooring supplier",
  kitchen: "Kitchen supplier",
  construction_company: "Construction company",
  architect: "Architect",
};

const DIRECTORY_TERMS: Record<ContractorTrade, string> = {
  all: "contractors",
  general: "general contractors",
  roofing: "roofing contractors",
  hvac: "HVAC contractors",
  plumbing: "plumbers",
  electrical: "electricians",
  supply: "building supply stores",
};

type OsmCacheEntry = {
  expires: number;
  ok: boolean;
  listings: ContractorListing[];
};
const cache = new Map<string, OsmCacheEntry>();

export async function lookupContractors(
  query: string,
  trade: ContractorTrade,
): Promise<ContractorLookupResult> {
  const place = await geocodeUsQuery(query);
  const cacheKey = `${place.lat.toFixed(4)},${place.lon.toFixed(4)}`;
  const cached = cache.get(cacheKey);
  const osm =
    cached && cached.expires > Date.now()
      ? cached
      : await loadOsmListings(place, cacheKey);

  const businesses = osm.listings
    .filter((item) => matchesTrade(item.category, trade))
    .slice(0, 60);

  return {
    query: place.query,
    city: place.city,
    stateAbbr: place.stateAbbr,
    zip: place.zip,
    trade,
    radiusKm: RADIUS_KM,
    geocodeSource: place.source,
    osmSource: "OpenStreetMap Overpass API",
    osmStatus: osm.ok ? "ok" : "unavailable",
    fallbackNote: osm.ok
      ? businesses.length
        ? null
        : `OpenStreetMap has no named ${DIRECTORY_TERMS[trade]} within ${RADIUS_KM} km of ${place.city}, ${place.stateAbbr}. Use the city directory links to check rated local pros.`
      : `OpenStreetMap lookup timed out or was unavailable. City directory links for ${place.city}, ${place.stateAbbr} are still available.`,
    businesses,
    directories: directoryLinks(place, trade),
  };
}

async function loadOsmListings(place: GeocodedPlace, cacheKey: string) {
  const osm = await fetchOverpass(place);
  const listings = osm.elements
    .map((element) => toListing(element, place))
    .filter((item): item is ContractorListing => item != null)
    .sort((a, b) => a.distanceMiles - b.distanceMiles);
  const entry = {
    expires: Date.now() + 30 * 60 * 1000,
    ok: osm.ok,
    listings,
  };
  if (osm.ok) cache.set(cacheKey, entry);
  return entry;
}

async function fetchOverpass(place: GeocodedPlace) {
  const query = `
    [out:json][timeout:20];
    (
      nwr["craft"~"^(carpenter|electrician|plumber|roofer|hvac|painter|tiler|floorer|builder|general_contractor)$"](around:${RADIUS_KM * 1000},${place.lat},${place.lon});
      nwr["shop"~"^(hardware|doityourself|trade|building_materials|paint|flooring|kitchen)$"](around:${RADIUS_KM * 1000},${place.lat},${place.lon});
      nwr["office"~"^(construction_company|architect)$"](around:${RADIUS_KM * 1000},${place.lat},${place.lon});
    );
    out center tags;
  `;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          "User-Agent": USER_AGENT,
        },
        body: new URLSearchParams({ data: query }),
        cache: "no-store",
        signal: AbortSignal.timeout(22000),
      });
      if (!response.ok) continue;
      const data = (await response.json()) as { elements?: OverpassElement[] };
      return { ok: true, elements: data.elements ?? [] };
    } catch {
      // Try the next public Overpass endpoint.
    }
  }
  return { ok: false, elements: [] as OverpassElement[] };
}

type OverpassElement = {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

function toListing(
  element: OverpassElement,
  place: GeocodedPlace,
): ContractorListing | null {
  const tags = element.tags ?? {};
  const name = tags.name?.trim();
  const category = categoryOf(tags);
  const lat = element.lat ?? element.center?.lat;
  const lon = element.lon ?? element.center?.lon;
  if (!name || !category || lat == null || lon == null) return null;

  const phone = firstTag(tags, ["phone", "contact:phone", "telephone"]);
  const website = normalizeWebsite(
    firstTag(tags, ["website", "contact:website", "url"]),
  );
  const address = formatAddress(tags);
  const location = [name, address, `${place.city}, ${place.stateAbbr}`]
    .filter(Boolean)
    .join(" ");

  return {
    id: `${element.type}/${element.id}`,
    name,
    trade: TRADE_LABELS[category] || category,
    category,
    address,
    phone,
    phoneHref: phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : null,
    website,
    distanceMiles: Number(milesBetween(place.lat, place.lon, lat, lon).toFixed(1)),
    googleReviewsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`,
    yelpReviewsUrl: `https://www.yelp.com/search?find_desc=${encodeURIComponent(name)}&find_loc=${encodeURIComponent(`${place.city}, ${place.stateAbbr}`)}`,
    osmUrl: `https://www.openstreetmap.org/${element.type}/${element.id}`,
  };
}

function categoryOf(tags: Record<string, string>) {
  if (tags.craft && CRAFTS.has(tags.craft)) return tags.craft;
  if (tags.shop && SHOPS.has(tags.shop)) return tags.shop;
  if (tags.office && OFFICES.has(tags.office)) return tags.office;
  return null;
}

function matchesTrade(category: string, trade: ContractorTrade) {
  if (trade === "all") return true;
  if (trade === "supply") return SHOPS.has(category);
  if (trade === "roofing") return category === "roofer";
  if (trade === "hvac") return category === "hvac";
  if (trade === "plumbing") return category === "plumber";
  if (trade === "electrical") return category === "electrician";
  return ["builder", "general_contractor", "construction_company", "carpenter", "architect"].includes(
    category,
  );
}

function directoryLinks(place: GeocodedPlace, trade: ContractorTrade) {
  const term = DIRECTORY_TERMS[trade];
  const loc = `${place.city}, ${place.stateAbbr}`;
  return [
    {
      name: "Google Maps",
      url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${term} in ${loc}`)}`,
      note: `Top-rated ${term} near ${loc}`,
    },
    {
      name: "Yelp",
      url: `https://www.yelp.com/search?find_desc=${encodeURIComponent(term)}&find_loc=${encodeURIComponent(loc)}`,
      note: `Yelp reviews for ${term} in ${loc}`,
    },
    {
      name: "BBB",
      url: `https://www.bbb.org/search?find_country=USA&find_text=${encodeURIComponent(term)}&find_loc=${encodeURIComponent(loc)}`,
      note: `BBB listings for ${term} in ${loc}`,
    },
  ];
}

function formatAddress(tags: Record<string, string>) {
  const street = [tags["addr:housenumber"], tags["addr:street"]]
    .filter(Boolean)
    .join(" ")
    .trim();
  const cityLine = [tags["addr:city"], tags["addr:state"]].filter(Boolean).join(", ");
  const parts = [street, cityLine, tags["addr:postcode"]].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

function firstTag(tags: Record<string, string>, keys: string[]) {
  for (const key of keys) {
    const value = tags[key]?.trim();
    if (value) return value;
  }
  return null;
}

function normalizeWebsite(value: string | null) {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${value}`;
}

function milesBetween(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 3958.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function contractorLookupError(error: unknown) {
  if (error instanceof LookupError) {
    return { message: error.message, status: error.status };
  }
  return {
    message: error instanceof Error ? error.message : "Contractor lookup failed",
    status: 500,
  };
}
