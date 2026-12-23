export type GeoHousingCensus = {
  geographyName: string;
  geographyLevel: "city" | "zip" | "state" | "us";
  medianHomeValue: number | null;
  medianYearBuilt: number | null;
  medianAgeYears: number | null;
  vacancyRatePct: number | null;
  housingUnits: number | null;
  vacantUnits: number | null;
  ownerOccupiedPct: number | null;
  renterOccupiedPct: number | null;
  threePlusBedroomPct: number | null;
  oneTwoBedroomPct: number | null;
  utilityGasHeatPct: number | null;
  electricHeatPct: number | null;
  fuelOilHeatPct: number | null;
  otherHeatPct: number | null;
};

export type RecommendedBuild = {
  name: string;
  badge: "High ROI" | "Buyer Must-Have" | "Local Stock Fit";
  whyHere: string;
  jobCost: number | null;
  costRecoupedPct: number | null;
  costSource: string;
};

export type RecommendedBuilds = {
  title: string;
  placeLabel: string;
  division: string;
  climate: string;
  profileLine: string;
  builds: RecommendedBuild[];
  skip: Array<{ title: string; reason: string }>;
  sources: string[];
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
  recommendedBuilds: RecommendedBuilds | null;
};
