export type DealInputs = {
  purchasePrice: number;
  arv: number;
  rehabBudget: number;
  ltcPct: number;
  interestRatePct: number;
  originationPoints: number;
  holdingMonths: number;
  buyingCosts: number;
  sellingCosts: number;
  closingCosts: number;
};

export type DealResult = {
  maxOffer70: number;
  within70: boolean;
  loanAmount: number;
  downPayment: number;
  originationFee: number;
  interestCost: number;
  totalCashNeeded: number;
  totalProjectCost: number;
  netProfit: number;
  roi: number;
};

export const DEFAULT_DEAL: DealInputs = {
  purchasePrice: 150000,
  arv: 250000,
  rehabBudget: 45000,
  ltcPct: 90,
  interestRatePct: 10,
  originationPoints: 2,
  holdingMonths: 4,
  buyingCosts: 3500,
  sellingCosts: 15000,
  closingCosts: 3000,
};

export function n(value: number) {
  return Number.isFinite(value) ? value : 0;
}

export function calculateDeal(raw: DealInputs): DealResult {
  const purchasePrice = n(raw.purchasePrice);
  const arv = n(raw.arv);
  const rehabBudget = n(raw.rehabBudget);
  const ltcPct = n(raw.ltcPct);
  const interestRatePct = n(raw.interestRatePct);
  const originationPoints = n(raw.originationPoints);
  const holdingMonths = n(raw.holdingMonths);
  const buyingCosts = n(raw.buyingCosts);
  const sellingCosts = n(raw.sellingCosts);
  const closingCosts = n(raw.closingCosts);

  const maxOffer70 = arv * 0.7 - rehabBudget;
  const within70 = purchasePrice <= maxOffer70;
  const loanAmount = (purchasePrice + rehabBudget) * (ltcPct / 100);
  const downPayment = Math.max(0, purchasePrice + rehabBudget - loanAmount);
  const originationFee = loanAmount * (originationPoints / 100);
  const interestCost =
    loanAmount * (interestRatePct / 100) * (holdingMonths / 12);
  const totalCashNeeded =
    downPayment + buyingCosts + closingCosts + originationFee + interestCost;
  const totalProjectCost =
    purchasePrice +
    rehabBudget +
    buyingCosts +
    sellingCosts +
    closingCosts +
    originationFee +
    interestCost;
  const netProfit = arv - totalProjectCost;
  const roi = totalCashNeeded > 0 ? (netProfit / totalCashNeeded) * 100 : 0;

  return {
    maxOffer70,
    within70,
    loanAmount,
    downPayment,
    originationFee,
    interestCost,
    totalCashNeeded,
    totalProjectCost,
    netProfit,
    roi,
  };
}
