import type { HousingStats } from "@/lib/housing-stats-types";
import type { MarketCity } from "@/lib/markets";

export type MarketLookupResult = {
  query: string;
  matchedPublishedMetro: boolean;
  publishedMetro: MarketCity | null;
  city: string;
  state: string;
  stateAbbr: string;
  zip: string | null;
  census: {
    medianHomeValue: number;
    housingUnits: number;
    medianHouseholdIncome: number;
    geographyName: string;
    geographyType: "place" | "zcta";
    source: string;
    year: string;
  };
  attom: {
    roiPct: number;
    benchmark: "metro" | "state" | "us";
    label: string;
    reportPeriod: string;
    publishedGrossProfit: number | null;
    sourceUrl: string;
  };
  estimatedGrossFlipSpread: number;
  estimateLabel: string;
  vsUsAveragePct: number;
  zillowUrl: string;
  redfinUrl: string;
  housingStats: HousingStats;
  placeGeoid: string | null;
};
