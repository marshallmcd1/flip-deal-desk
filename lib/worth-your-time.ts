export type PayMode = "hourly" | "salary";

export type WorthInputs = {
  payMode: PayMode;
  hourlyRate: number;
  annualSalary: number;
  hoursPerWeek: number;
  huntWeeks: number;
  rehabWeeks: number;
  listingWeeks: number;
};

export type WorthResult = {
  dayJobHourly: number;
  totalWeeks: number;
  totalMonths: number;
  totalPersonalHours: number;
  effectiveHourly: number;
  breakEvenProfit: number;
  riskTarget: number;
  riskPremium: number;
  cashFloor: number;
  verdict: "worth" | "borderline" | "not";
  verdictLabel: string;
};

export const DEFAULT_WORTH: WorthInputs = {
  payMode: "hourly",
  hourlyRate: 35,
  annualSalary: 72800,
  hoursPerWeek: 15,
  huntWeeks: 6,
  rehabWeeks: 16,
  listingWeeks: 7,
};

export const HOURS_PRESETS = [
  { hours: 10, label: "10 hrs (hands-off GC)" },
  { hours: 20, label: "20 hrs (active manage)" },
  { hours: 40, label: "40 hrs (full-time DIY)" },
] as const;

export function hourlyFromPay(inputs: WorthInputs) {
  if (inputs.payMode === "salary") {
    return inputs.annualSalary > 0 ? inputs.annualSalary / 2080 : 0;
  }
  return inputs.hourlyRate;
}

export function listingWeeksFromDom(domDays: number) {
  if (!Number.isFinite(domDays) || domDays <= 0) return DEFAULT_WORTH.listingWeeks;
  return Math.round((domDays / 7 + 1) * 10) / 10;
}

export function calculateWorth(
  inputs: WorthInputs,
  netProfit: number,
  cashNeeded: number,
): WorthResult {
  const dayJobHourly = hourlyFromPay(inputs);
  const totalWeeks =
    Math.max(0, inputs.huntWeeks) +
    Math.max(0, inputs.rehabWeeks) +
    Math.max(0, inputs.listingWeeks);
  const totalMonths = totalWeeks / 4;
  const totalPersonalHours = Math.max(0, inputs.hoursPerWeek) * totalWeeks;
  const effectiveHourly =
    totalPersonalHours > 0 ? netProfit / totalPersonalHours : 0;
  const breakEvenProfit = totalPersonalHours * dayJobHourly;
  const riskPremium = breakEvenProfit * 0.35;
  const cashFloor = Math.max(15000, cashNeeded * 0.1);
  const riskTarget = Math.max(breakEvenProfit + riskPremium, cashFloor);

  let verdict: WorthResult["verdict"] = "not";
  let verdictLabel = "Not Worth It — Take the Job";
  if (netProfit >= riskTarget && effectiveHourly >= dayJobHourly) {
    verdict = "worth";
    verdictLabel = "Worth It";
  } else if (netProfit > 0 && effectiveHourly >= dayJobHourly) {
    verdict = "borderline";
    verdictLabel = "Borderline";
  }

  return {
    dayJobHourly,
    totalWeeks,
    totalMonths,
    totalPersonalHours,
    effectiveHourly,
    breakEvenProfit,
    riskTarget,
    riskPremium,
    cashFloor,
    verdict,
    verdictLabel,
  };
}
