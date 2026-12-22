"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { WorthYourTime } from "@/components/WorthYourTime";
import { calculateDeal, DEFAULT_DEAL, type DealInputs } from "@/lib/calculator";
import { money, pct } from "@/lib/format";
import {
  DEFAULT_WORTH,
  listingWeeksFromDom,
  type WorthInputs,
} from "@/lib/worth-your-time";

function Field({
  label,
  value,
  onChange,
  prefix,
  suffix,
  step = "1",
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  prefix?: string;
  suffix?: string;
  step?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-muted">{label}</span>
      <div className="relative">
        {prefix ? (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            {prefix}
          </span>
        ) : null}
        <input
          className={`field ${prefix ? "field-prefix" : ""} ${suffix ? "field-suffix" : ""}`}
          type="number"
          inputMode="decimal"
          step={step}
          value={Number.isFinite(value) ? value : 0}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        {suffix ? (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted">
            {suffix}
          </span>
        ) : null}
      </div>
    </label>
  );
}

export function DealCalculator() {
  const searchParams = useSearchParams();
  const rehabFromQuery = Number(searchParams.get("rehab"));
  const purchaseFromQuery = Number(searchParams.get("purchase"));
  const domFromQuery = Number(searchParams.get("dom"));
  const [inputs, setInputs] = useState<DealInputs>({
    ...DEFAULT_DEAL,
    purchasePrice:
      Number.isFinite(purchaseFromQuery) && purchaseFromQuery > 0
        ? purchaseFromQuery
        : DEFAULT_DEAL.purchasePrice,
    rehabBudget:
      Number.isFinite(rehabFromQuery) && rehabFromQuery > 0
        ? rehabFromQuery
        : DEFAULT_DEAL.rehabBudget,
  });
  const [worth, setWorth] = useState<WorthInputs>({
    ...DEFAULT_WORTH,
    rehabWeeks: DEFAULT_DEAL.holdingMonths * 4,
    listingWeeks:
      Number.isFinite(domFromQuery) && domFromQuery > 0
        ? listingWeeksFromDom(domFromQuery)
        : DEFAULT_WORTH.listingWeeks,
  });

  const result = useMemo(() => calculateDeal(inputs), [inputs]);

  function set<K extends keyof DealInputs>(key: K, value: number) {
    setInputs((current) => ({ ...current, [key]: value }));
    if (key === "holdingMonths") {
      setWorth((current) => ({ ...current, rehabWeeks: Math.max(0, value) * 4 }));
    }
  }

  return (
    <section id="calculator" className="card overflow-hidden">
      <div className="border-b border-line bg-[#f8f3ea] px-4 py-4 sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-forest">
          Deal calculator
        </p>
        <h1 className="serif mt-1 text-3xl leading-tight sm:text-4xl">
          Does this flip still work after financing?
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Purchase, rehab, hard money carry, and the 70% rule in one place.
          Numbers update as you type.
        </p>
      </div>

      <div className="grid gap-3 border-b border-line px-4 py-4 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
        <ResultTile
          label="Estimated net profit"
          value={money(result.netProfit)}
          tone={result.netProfit >= 0 ? "good" : "bad"}
        />
        <ResultTile label="ROI on cash" value={pct(result.roi)} />
        <ResultTile label="Total cash needed" value={money(result.totalCashNeeded)} />
        <ResultTile
          label="70% rule max offer"
          value={money(result.maxOffer70)}
          hint={result.within70 ? "Purchase is within the 70% rule" : "Purchase is above the 70% max offer"}
          tone={result.within70 ? "good" : "bad"}
        />
      </div>

      <div className="grid gap-6 px-4 py-5 lg:grid-cols-[1.2fr_0.8fr] sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Purchase price" prefix="$" value={inputs.purchasePrice} onChange={(v) => set("purchasePrice", v)} />
          <Field label="After-repair value (ARV)" prefix="$" value={inputs.arv} onChange={(v) => set("arv", v)} />
          <Field label="Rehab budget" prefix="$" value={inputs.rehabBudget} onChange={(v) => set("rehabBudget", v)} />
          <Field label="Loan-to-cost" suffix="%" value={inputs.ltcPct} onChange={(v) => set("ltcPct", v)} step="0.1" />
          <Field label="Interest rate" suffix="%" value={inputs.interestRatePct} onChange={(v) => set("interestRatePct", v)} step="0.01" />
          <Field label="Origination points" suffix="pts" value={inputs.originationPoints} onChange={(v) => set("originationPoints", v)} step="0.125" />
          <Field label="Holding months" value={inputs.holdingMonths} onChange={(v) => set("holdingMonths", v)} />
          <Field label="Buying costs" prefix="$" value={inputs.buyingCosts} onChange={(v) => set("buyingCosts", v)} />
          <Field label="Selling costs" prefix="$" value={inputs.sellingCosts} onChange={(v) => set("sellingCosts", v)} />
          <Field label="Closing costs" prefix="$" value={inputs.closingCosts} onChange={(v) => set("closingCosts", v)} />
        </div>

        <aside className="rounded-2xl bg-[#f8f3ea] p-4">
          <h2 className="serif text-xl">Deal stack</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <Row label="Loan amount" value={money(result.loanAmount)} />
            <Row label="Cash down / gap" value={money(result.downPayment)} />
            <Row label="Origination fee" value={money(result.originationFee)} />
            <Row label="Interest carry" value={money(result.interestCost)} />
            <Row label="All-in project cost" value={money(result.totalProjectCost)} />
          </dl>
          <p className="mt-4 text-xs leading-5 text-muted">
            Loan amount uses LTC on purchase plus rehab. Interest is modeled as
            interest-only for the hold. Selling costs reduce profit and are not
            treated as cash to close.
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <Link href="/rehab-costs" className="btn btn-ghost w-full">
              Estimate rehab from benchmarks
            </Link>
            <Link href="/lenders" className="btn btn-ghost w-full">
              Compare hard money lenders
            </Link>
            <a href="#worth-your-time" className="btn btn-ghost w-full">
              Flip vs. day job
            </a>
          </div>
        </aside>
      </div>

      <WorthYourTime
        deal={inputs}
        result={result}
        worth={worth}
        onWorthChange={setWorth}
        onHoldingMonthsChange={(months) => set("holdingMonths", months)}
      />
    </section>
  );
}

function ResultTile({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "good" | "bad";
}) {
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-3">
      <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted">{label}</p>
      <p
        className={`mt-1 text-2xl font-semibold tabular-nums ${
          tone === "bad" ? "text-[#9b2c2c]" : tone === "good" ? "text-forest" : "text-ink"
        }`}
      >
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line/70 py-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
