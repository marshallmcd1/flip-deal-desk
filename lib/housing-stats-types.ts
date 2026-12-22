export type GeoHousingCensus = {
  geographyName: string;
  geographyLevel: "city" | "zip" | "state" | "us";
  medianHomeValue: number | null;
  medianYearBuilt: number | null;
  medianAgeYears: number | null;
  vacancyRatePct: number | null;
  housingUnits: number | null;
  vacantUnits: number | null;
};

export type DaysOnMarketStat = {
  medianDaysOnMarket: number;
  activeListingCount: number | null;
  geographyName: string;
  geographyLevel: "metro" | "state" | "us";
  month: string;
  source: string;
  sourceUrl: string;
};

export type HousingStats = {
  local: GeoHousingCensus | null;
  state: GeoHousingCensus;
  us: GeoHousingCensus;
  daysOnMarket: DaysOnMarketStat | null;
  stateDaysOnMarket: DaysOnMarketStat | null;
  usDaysOnMarket: DaysOnMarketStat | null;
  purchaseSpeedLabel: string | null;
  purchaseSpeedBasis: string | null;
  attomFlipDays: number;
  attomFlipDaysSource: string;
  attomFlipDaysUrl: string;
  censusSource: string;
  ageNote: string;
};
