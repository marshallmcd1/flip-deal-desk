"use client";

import { money } from "@/lib/format";
import type { DealInputs, DealResult } from "@/lib/calculator";
import {
  calculateWorth,
  HOURS_PRESETS,
  type WorthInputs,
} from "@/lib/worth-your-time";

export function WorthYourTime({
  deal,
  result,
  worth,
  onWorthChange,
  onHoldingMonthsChange,
}: {
  deal: DealInputs;
  result: DealResult;
  worth: WorthInputs;
  onWorthChange: (next: WorthInputs) => void;
  onHoldingMonthsChange: (months: number) => void;
}) {
  const math = calculateWorth(worth, result.netProfit, result.totalCashNeeded);
  const huntShare = share(worth.huntWeeks, math.totalWeeks);
  const rehabShare = share(worth.rehabWeeks, math.totalWeeks);
  const listShare = share(worth.listingWeeks, math.totalWeeks);

  function patch(partial: Partial<WorthInputs>) {
    onWorthChange({ ...worth, ...partial });
  }

  return (
    <section id="worth-your-time" className="scroll-mt-4 border-t border-line px-4 py-5 sm:px-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-forest">
        Flip vs. day job
      </p>
      <h2 className="serif mt-1 text-2xl sm:text-3xl">Worth Your Time? (Flip vs. Day Job)</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
        Live math from this deal&apos;s purchase price, rehab, holding costs, cash
        needed, and net profit. Hours and payday timing stay editable.
      </p>

      <div
        className={`mt-4 rounded-2xl px-4 py-3 text-white ${
          math.verdict === "worth"
            ? "bg-forest"
            : math.verdict === "borderline"
              ? "bg-gold"
              : "bg-[#9b2c2c]"
        }`}
      >
        <p className="text-xs uppercase tracking-[0.14em] opacity-80">Verdict</p>
        <p className="serif mt-1 text-2xl">{math.verdictLabel}</p>
        <p className="mt-1 text-sm leading-6 opacity-90">
          {math.verdict === "worth"
            ? "This flip beats your day-job hourly rate and the risk/capital premium."
            : math.verdict === "borderline"
              ? "It beats hourly job pay, but barely covers the risk and tied-up cash."
              : "The effective hourly rate is below your day job, or net profit is negative."}
        </p>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="order-2 space-y-4 lg:order-1">
          <div>
            <p className="mb-2 text-sm font-medium text-muted">Your day-job pay</p>
            <div className="mb-2 flex flex-wrap gap-2">
              <button
                type="button"
                className={`btn ${worth.payMode === "hourly" ? "btn-primary" : "btn-ghost"}`}
                onClick={() => patch({ payMode: "hourly" })}
              >
                Hourly
              </button>
              <button
                type="button"
                className={`btn ${worth.payMode === "salary" ? "btn-primary" : "btn-ghost"}`}
                onClick={() => patch({ payMode: "salary" })}
              >
                Annual salary
              </button>
            </div>
            {worth.payMode === "hourly" ? (
              <NumberField
                label="Hourly rate"
                prefix="$"
                suffix="/hr"
                value={worth.hourlyRate}
                onChange={(hourlyRate) => patch({ hourlyRate })}
              />
            ) : (
              <NumberField
                label="Annual salary"
                prefix="$"
                suffix="/yr"
                value={worth.annualSalary}
                onChange={(annualSalary) => patch({ annualSalary })}
              />
            )}
            <p className="mt-1 text-xs text-muted">
              Day-job hourly equivalent: {money(math.dayJobHourly, 2)}/hr
              {worth.payMode === "salary" ? " (salary ÷ 2,080 hours)" : ""}.
            </p>
          </div>

          <div>
            <NumberField
              label="Your hands-on hours/week"
              suffix="hrs/wk"
              value={worth.hoursPerWeek}
              onChange={(hoursPerWeek) => patch({ hoursPerWeek })}
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {HOURS_PRESETS.map((preset) => (
                <button
                  key={preset.hours}
                  type="button"
                  className={`btn ${worth.hoursPerWeek === preset.hours ? "btn-primary" : "btn-ghost"}`}
                  onClick={() => patch({ hoursPerWeek: preset.hours })}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <NumberField
              label="Deal hunt & closing"
              suffix="wks"
              value={worth.huntWeeks}
              onChange={(huntWeeks) => patch({ huntWeeks })}
            />
            <NumberField
              label="Rehab & permits"
              suffix="wks"
              value={worth.rehabWeeks}
              onChange={(rehabWeeks) => {
                patch({ rehabWeeks });
                onHoldingMonthsChange(Math.max(0, rehabWeeks / 4));
              }}
            />
            <NumberField
              label="List, finance & close"
              suffix="wks"
              value={worth.listingWeeks}
              onChange={(listingWeeks) => patch({ listingWeeks })}
            />
          </div>
          <p className="text-xs leading-5 text-muted">
            Rehab weeks stay synced with the calculator holding period (
            {deal.holdingMonths} months × 4 weeks). Listing weeks default to 7, or
            Realtor.com days on market ÷ 7 plus 1 week to close when you arrive from
            Markets.
          </p>
        </div>

        <div className="order-1 space-y-3 lg:order-2">
          <OutputTile
            label="Cash needed upfront"
            value={money(result.totalCashNeeded)}
            note={
              result.fundingMode === "cash"
                ? `All-cash: purchase ${money(deal.purchasePrice)} + rehab ${money(deal.rehabBudget)} + buying ${money(deal.buyingCosts)} + closing ${money(deal.closingCosts)} + holding costs ${money(deal.holdingCosts)}. No loan interest or points.`
                : `Down payment/gap ${money(result.downPayment)} + buying ${money(deal.buyingCosts)} + closing ${money(deal.closingCosts)} + holding costs ${money(deal.holdingCosts)} + points ${money(result.originationFee)} + holding interest ${money(result.interestCost)}. Rehab not covered by the loan is already in the down-payment gap.`
            }
          />
          <OutputTile
            label="Total time until payday"
            value={`${math.totalWeeks.toFixed(1)} weeks`}
            note={`${math.totalMonths.toFixed(1)} months from day 1 until the sale closes and you get paid.`}
          />
          <div className="rounded-xl border border-line bg-white p-3">
            <p className="text-xs uppercase tracking-[0.12em] text-muted">Phase bar</p>
            <div className="mt-2 flex h-4 overflow-hidden rounded-full bg-[#efe8db]">
              <span className="bg-gold" style={{ width: `${huntShare}%` }} />
              <span className="bg-forest" style={{ width: `${rehabShare}%` }} />
              <span className="bg-[#1d4e89]" style={{ width: `${listShare}%` }} />
            </div>
            <p className="mt-2 text-xs leading-5 text-muted">
              Find & Close {worth.huntWeeks} wks → Rehab {worth.rehabWeeks} wks → Sell
              & Close {worth.listingWeeks} wks
            </p>
          </div>
          <OutputTile
            label="Your effective hourly rate"
            value={`${money(math.effectiveHourly, 2)}/hr`}
            note={`${money(result.netProfit)} net profit ÷ ${math.totalPersonalHours.toFixed(0)} personal hours, vs ${money(math.dayJobHourly, 2)}/hr at the day job.`}
          />
          <OutputTile
            label="Break-even vs. day job"
            value={money(math.breakEvenProfit)}
            note={`${math.totalPersonalHours.toFixed(0)} hours × ${money(math.dayJobHourly, 2)}/hr. That is what the same hours would earn at work, with zero capital risk.`}
          />
          <OutputTile
            label="Worth the risk target"
            value={money(math.riskTarget)}
            note={`Break-even + 35% risk and capital premium (${money(math.riskPremium)}), or at least $15,000 / 10% of cash at risk (${money(math.cashFloor)}), whichever is higher.`}
          />
        </div>
      </div>
    </section>
  );
}

function share(part: number, total: number) {
  if (total <= 0) return 0;
  return Math.max(0, (part / total) * 100);
}

function NumberField({
  label,
  value,
  onChange,
  prefix,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  prefix?: string;
  suffix?: string;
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
          step="0.1"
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

function OutputTile({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-white p-3">
      <p className="text-xs uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-xs leading-5 text-muted">{note}</p>
    </div>
  );
}
