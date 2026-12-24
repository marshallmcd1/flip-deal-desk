export const CONTRACTOR_TRADES = [
  "all",
  "general",
  "roofing",
  "hvac",
  "plumbing",
  "electrical",
  "supply",
] as const;

export type ContractorTrade = (typeof CONTRACTOR_TRADES)[number];

export type ContractorListing = {
  id: string;
  name: string;
  trade: string;
  category: string;
  address: string | null;
  phone: string | null;
  phoneHref: string | null;
  website: string | null;
  distanceMiles: number;
  googleReviewsUrl: string;
  yelpReviewsUrl: string;
  osmUrl: string;
};

export type ContractorLookupResult = {
  query: string;
  city: string;
  stateAbbr: string;
  zip: string | null;
  trade: ContractorTrade;
  radiusKm: number;
  geocodeSource: string;
  osmSource: string;
  osmStatus: "ok" | "unavailable";
  fallbackNote: string | null;
  businesses: ContractorListing[];
  directories: Array<{ name: string; url: string; note: string }>;
};

export function isContractorTrade(value: string): value is ContractorTrade {
  return (CONTRACTOR_TRADES as readonly string[]).includes(value);
}
