"use client";

import { useMemo, useState } from "react";
import { money, pct } from "@/lib/format";

export type BarItem = {
  id: string;
  label: string;
  value: number;
  secondary?: string;
  period?: string;
  accent?: boolean;
};

export function HorizontalBars({
  items,
  selectedId,
  benchmark,
  valueLabel,
  formatValue,
  onSelect,
}: {
  items: BarItem[];
  selectedId?: string;
  benchmark?: { label: string; value: number };
  valueLabel: string;
  formatValue: (value: number) => string;
  onSelect?: (id: string) => void;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const max = Math.max(
    ...items.map((item) => Math.abs(item.value)),
    Math.abs(benchmark?.value ?? 0),
    1,
  );
  const active = items.find((item) => item.id === (activeId || selectedId));

  return (
    <div>
      <div className="max-h-[28rem] space-y-2 overflow-y-auto pr-1">
        {benchmark ? (
          <BarRow
            label={benchmark.label}
            value={benchmark.value}
            max={max}
            formatValue={formatValue}
            tone="benchmark"
          />
        ) : null}
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className="block w-full text-left"
            onMouseEnter={() => setActiveId(item.id)}
            onFocus={() => setActiveId(item.id)}
            onClick={() => {
              setActiveId(item.id);
              onSelect?.(item.id);
            }}
          >
            <BarRow
              label={item.label}
              value={item.value}
              max={max}
              formatValue={formatValue}
              secondary={item.secondary}
              period={item.period}
              tone={
                item.accent ? "search" : item.id === selectedId ? "selected" : "default"
              }
            />
          </button>
        ))}
      </div>
      <p className="mt-3 min-h-10 text-sm text-muted">
        {active
          ? `${active.label}: ${formatValue(active.value)} ${valueLabel}${
              active.secondary ? ` · ${active.secondary}` : ""
            }${active.period ? ` · ${active.period}` : ""}`
          : `Tap or hover a bar for the sourced ${valueLabel}.`}
      </p>
    </div>
  );
}

function BarRow({
  label,
  value,
  max,
  formatValue,
  secondary,
  period,
  tone,
}: {
  label: string;
  value: number;
  max: number;
  formatValue: (value: number) => string;
  secondary?: string;
  period?: string;
  tone: "default" | "selected" | "benchmark" | "search";
}) {
  const width = `${Math.max(4, (Math.abs(value) / max) * 100)}%`;
  const fill =
    tone === "search"
      ? "bg-[#1d4e89]"
      : tone === "selected"
        ? "bg-forest"
        : tone === "benchmark"
          ? "bg-gold"
          : value < 0
            ? "bg-[#9b2c2c]"
            : "bg-[#8aa392]";

  return (
    <div
      className={`rounded-xl px-2 py-2 ${
        tone === "search"
          ? "bg-[#e4eef8]"
          : tone === "selected"
            ? "bg-[#e7efe9]"
            : tone === "benchmark"
              ? "bg-[#f6ecda]"
              : ""
      }`}
    >
      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">
          {label}
          {period ? <span className="ml-2 text-xs text-muted">{period}</span> : null}
        </span>
        <span className="shrink-0 tabular-nums font-semibold">{formatValue(value)}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-[#efe8db]">
        <div className={`h-full rounded-full ${fill}`} style={{ width }} />
      </div>
      {secondary ? <p className="mt-1 text-xs text-muted">{secondary}</p> : null}
    </div>
  );
}

export function SeasonalityChart({
  months,
  buyMonth,
  sellMonth,
}: {
  months: Array<{
    month: string;
    sellerPremiumPct: number;
    buyRating: string;
    sellRating: string;
    note: string;
  }>;
  buyMonth?: string;
  sellMonth?: string;
}) {
  const [active, setActive] = useState(buyMonth || months[0]?.month || "");
  const max = Math.max(...months.map((month) => month.sellerPremiumPct), 1);
  const activeMonth = useMemo(
    () => months.find((month) => month.month === active) ?? months[0],
    [active, months],
  );

  return (
    <div>
      <div className="flex h-56 items-end gap-1 sm:gap-2">
        {months.map((month) => {
          const height = `${(month.sellerPremiumPct / max) * 100}%`;
          const isBuy = month.month === buyMonth;
          const isSell = month.month === sellMonth;
          const buyTone =
            month.buyRating === "Best to Buy" || month.buyRating === "Good to Buy";
          const sellTone =
            month.sellRating === "Best to Sell" || month.sellRating === "Strong to Sell";
          const fill = isSell
            ? "bg-forest"
            : isBuy
              ? "bg-gold"
              : sellTone
                ? "bg-[#8aa392]"
                : buyTone
                  ? "bg-[#d7b07a]"
                  : "bg-[#cfc4b2]";
          return (
            <button
              key={month.month}
              type="button"
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
              onMouseEnter={() => setActive(month.month)}
              onFocus={() => setActive(month.month)}
              onClick={() => setActive(month.month)}
              aria-label={`${month.month} seller premium ${month.sellerPremiumPct}%`}
            >
              <span className="mb-1 text-[10px] tabular-nums text-muted sm:text-xs">
                {month.sellerPremiumPct.toFixed(1)}
              </span>
              <span
                className={`w-full rounded-t-md ${fill} ${
                  isBuy || isSell ? "ring-2 ring-ink/30" : ""
                }`}
                style={{ height }}
              />
              <span className="mt-1 text-[10px] font-medium sm:text-xs">{month.month}</span>
            </button>
          );
        })}
      </div>
      {activeMonth ? (
        <p className="mt-3 text-sm leading-6 text-muted">
          <span className="font-semibold text-ink">{activeMonth.month}: </span>
          {activeMonth.sellerPremiumPct}% seller premium · Buy: {activeMonth.buyRating} · Sell:{" "}
          {activeMonth.sellRating}. {activeMonth.note}
        </p>
      ) : null}
    </div>
  );
}

export function formatRoi(value: number) {
  return pct(value);
}

export function formatProfit(value: number) {
  return money(value);
}
