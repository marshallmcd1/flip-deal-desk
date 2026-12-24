export type EntryType = "lender" | "rehab_cost" | "flip";
export type SubmissionType = "flip" | "rehab_cost" | "lender";

export type Lender = {
  name: string;
  websiteUrl: string;
  statesServed: string;
  rateRange: string | null;
  points: string | null;
  maxLtc: string | null;
  maxLtv: string | null;
  daysToClose: string | null;
  minExperience: string | null;
  loanRange: string | null;
  notes: string;
  sourceUrl: string;
  featured?: boolean;
  slug?: string;
};

export type RehabCost = {
  title: string;
  category: string;
  metro: string;
  lowCost: number;
  highCost: number;
  unit: string;
  scopeNotes: string;
  sourceUrl: string;
  slug?: string;
};

export type FlipBreakdown = {
  title: string;
  city: string;
  state: string;
  propertyType: string;
  purchasePrice: number;
  rehabCost: number;
  salePrice: number;
  grossSpread: number;
  profitAsReported: number | null;
  daysHeld: number | null;
  summary: string;
  lesson: string;
  sourceUrl: string;
  slug?: string;
};

export type SeedFile = {
  business: string;
  compiledAt: string;
  notes: string;
  lenders: Lender[];
  rehabCosts: RehabCost[];
  flipBreakdowns: FlipBreakdown[];
};

export type SponsorWeek = {
  id?: number;
  slug: string;
  name: string;
  tagline: string | null;
  targetUrl: string;
  active: boolean;
  weekStart: string | null;
};

export type SiteStats = {
  pageviews: number;
  subscribers: number;
  entries: number;
  lenders: number;
  rehabCosts: number;
  flips: number;
};
