import markets from "@/data/markets.json";

export type NationalBenchmark = {
  reportPeriod: string;
  medianPurchasePrice: number;
  medianResalePrice: number;
  grossProfit: number;
  grossRoiPct: number;
  flipRatePct: number;
  homesFlipped: number;
  avgDaysToFlip: number;
  sourceUrl: string;
};

export type MarketCity = {
  id: string;
  city: string;
  state: string;
  metroName: string;
  grossProfit: number | null;
  grossRoiPct: number | null;
  medianPurchasePrice: number | null;
  medianResalePrice: number | null;
  flipRatePct: number | null;
  reportPeriod: string;
  sourceUrl: string;
  notes?: string;
  grossProfitBasis?: string;
  grossRoiPctPriorYear?: number;
  priorYearPeriod?: string;
};

export type MarketState = {
  state: string;
  rankByFlipRate: number;
  flips: number;
  flipRatePct: number;
  grossProfit: number;
  grossRoiPct: number;
  reportPeriod: string;
  sourceUrl: string;
};

export type RedfinZipMedian = {
  medianSalePrice: number;
  period: string;
  yoyChangePct: number;
  homeTypes: string;
  sourceUrl: string;
};

export type Neighborhood = {
  name: string;
  zipCodes: string[];
  typicalHomePrice: number | string;
  typicalHomePriceBasis: string;
  flipAppeal: string;
  relativeRank: string;
  zillowSearchUrl: string;
  redfinSearchUrl: string;
  sourceUrl: string;
  zillowSearchUrls?: string[];
  redfinSearchUrls?: string[];
  redfinZipMedianSalePrice?: RedfinZipMedian;
  medianArv?: number;
  salesTrailing12Mo?: number;
  renovatedArvRange?: number[];
  typicalRenovationCostRange?: number[];
  acquisitionPriceRange?: Array<number | null>;
  renovatedSaleRange?: number[];
  zipNote?: string;
  flipStatsLast5Years?: {
    flips: number;
    typicalBuyPrice: number;
    typicalResalePrice: number;
    medianValueAdded: number;
    valueAddedPct: number;
    estRenovationPlusHolding: number;
    medianDaysHeld: number;
  };
  flipStats?: {
    tomoRank: number;
    avgInitialPurchasePrice: number;
    avgResalePrice: number;
    avgPctChange: number;
  };
  fiveYearChangePct?: number;
  oneYearChangePct?: number;
};

export type NeighborhoodCity = {
  city: string;
  state: string;
  neighborhoods: Neighborhood[];
};

export type SeasonMonth = {
  monthIndex: number;
  month: string;
  sellerPremiumPct: number;
  buyRating: string;
  sellRating: string;
  note: string;
  numberOfSales: number;
  medianSalesPrice: number;
  medianAvm: number;
};

export type MarketsFile = {
  notes: string;
  nationalBenchmark: NationalBenchmark;
  cities: MarketCity[];
  states: MarketState[];
  neighborhoodsByCity: Record<string, NeighborhoodCity>;
  seasonality: SeasonMonth[];
  seasonalitySource: {
    sourceName: string;
    sourceUrl: string;
    metric: string;
    summary: string;
    flipperTip: string;
  };
};

export const marketsData = markets as MarketsFile;

export function citiesWithRoi(cities: MarketCity[] = marketsData.cities) {
  return cities
    .filter((city) => city.grossRoiPct !== null)
    .sort((a, b) => (b.grossRoiPct ?? 0) - (a.grossRoiPct ?? 0));
}

export function rankByRoi<T extends { grossRoiPct: number | null }>(
  items: T[],
  value: number,
) {
  const ranked = [...items]
    .filter((item) => item.grossRoiPct !== null)
    .sort((a, b) => (b.grossRoiPct ?? 0) - (a.grossRoiPct ?? 0));
  const index = ranked.findIndex((item) => item.grossRoiPct === value);
  return { rank: index + 1, total: ranked.length };
}

export function rankStatesBy(
  states: MarketState[],
  key: "grossRoiPct" | "grossProfit",
  value: number,
) {
  const ranked = [...states].sort((a, b) => b[key] - a[key]);
  const index = ranked.findIndex((item) => item[key] === value);
  return { rank: index + 1, total: ranked.length };
}

export function formatTypicalPrice(value: number | string) {
  if (typeof value === "number") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  }
  return value;
}

export function typicalPriceNumber(value: number | string) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const match = String(value).replace(/,/g, "").match(/(\d+(\.\d+)?)/);
  return match ? Number(match[1]) : null;
}

export function neighborhoodSearchLinks(neighborhood: Neighborhood) {
  const zillow = neighborhood.zillowSearchUrls?.length
    ? neighborhood.zillowSearchUrls
    : [neighborhood.zillowSearchUrl];
  const redfin = neighborhood.redfinSearchUrls?.length
    ? neighborhood.redfinSearchUrls
    : [neighborhood.redfinSearchUrl];
  return { zillow, redfin };
}

export function isBestBuyMonth(month: SeasonMonth) {
  return month.buyRating === "Best to Buy" || month.buyRating === "Good to Buy";
}

export function isBestSellMonth(month: SeasonMonth) {
  return month.sellRating === "Best to Sell" || month.sellRating === "Strong to Sell";
}

export function optimalHoldPair(months: SeasonMonth[], holdMonths: number) {
  let best = {
    buy: months[0],
    sell: months[holdMonths % 12],
    spread: Number.NEGATIVE_INFINITY,
  };

  for (const buy of months) {
    const sellIndex = (buy.monthIndex - 1 + holdMonths) % 12;
    const sell = months[sellIndex];
    const spread = sell.sellerPremiumPct - buy.sellerPremiumPct;
    if (spread > best.spread) {
      best = { buy, sell, spread };
    }
  }

  return best;
}
