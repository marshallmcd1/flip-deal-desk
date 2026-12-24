"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { money, pct } from "@/lib/format";
import { HousingStatsGrid } from "@/components/HousingStatsGrid";
import type { MarketLookupResult } from "@/lib/market-lookup-types";

const EXAMPLES = ["Manitowoc, WI", "Pittsburgh, PA", "Memphis, TN", "54220"];

export function MarketSearch({
  onResult,
}: {
  onResult: (result: MarketLookupResult | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<MarketLookupResult | null>(null);

  async function runSearch(nextQuery: string) {
    const q = nextQuery.trim();
    if (!q) {
      setStatus("error");
      setError("Enter a US city, town, or 5-digit ZIP code.");
      return;
    }
    setQuery(q);
    setStatus("loading");
    setError("");
    try {
      const response = await fetch(`/api/markets/lookup?q=${encodeURIComponent(q)}`);
      const data = (await response.json()) as MarketLookupResult & { error?: string };
      if (!response.ok) {
        setStatus("error");
        setResult(null);
        onResult(null);
        setError(data.error || "Could not look up that place.");
        return;
      }
      setResult(data);
      onResult(data);
      setStatus("idle");
    } catch {
      setStatus("error");
      setResult(null);
      onResult(null);
      setError("Could not look up that place.");
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void runSearch(query);
  }

  return (
    <section className="card p-4 sm:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-forest">
        Nationwide search
      </p>
      <h2 className="serif mt-1 text-2xl">Search any US city or ZIP</h2>
      <p className="mt-1 max-w-3xl text-sm leading-6 text-muted">
        Looks up any US city, town, or 5-digit ZIP. Local home values come from Census
        ACS. Flip ROI uses a published ATTOM metro figure when we have one, otherwise
        the state or US Q3 2026 benchmark.
      </p>
      <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          className="field"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Manitowoc, WI or 54220"
          aria-label="Search any US city or ZIP"
        />
        <button className="btn btn-primary shrink-0" type="submit" disabled={status === "loading"}>
          {status === "loading" ? "Searching…" : "Search"}
        </button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            className="btn btn-ghost"
            onClick={() => void runSearch(example)}
          >
            {example}
          </button>
        ))}
      </div>
      {error ? <p className="mt-3 text-sm text-[#9b2c2c]">{error}</p> : null}
      {result ? <LocalMarketCard result={result} /> : null}
    </section>
  );
}

function LocalMarketCard({ result }: { result: MarketLookupResult }) {
  const vs =
    result.vsUsAveragePct >= 0
      ? `+${result.vsUsAveragePct.toFixed(1)}% vs US average`
      : `${result.vsUsAveragePct.toFixed(1)}% vs US average`;

  return (
    <article className="mt-5 rounded-2xl border border-line bg-[#f8f3ea] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.12em] text-muted">
            {result.zip ? `ZIP ${result.zip}` : "Census place"}
          </p>
          <h3 className="serif mt-1 text-2xl">
            {result.city}, {result.stateAbbr}
          </h3>
        </div>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-forest">
          {vs}
        </span>
      </div>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Census median home value" value={money(result.census.medianHomeValue)} />
        <Stat label="Housing units" value={result.census.housingUnits.toLocaleString()} />
        <Stat
          label="Median household income"
          value={money(result.census.medianHouseholdIncome)}
        />
        <Stat
          label={
            result.attom.benchmark === "metro"
              ? "Published metro ATTOM ROI"
              : result.attom.benchmark === "state"
                ? "State ATTOM flip ROI"
                : "US ATTOM flip ROI"
          }
          value={pct(result.attom.roiPct)}
        />
      </dl>
      <p className="mt-4 text-xs uppercase tracking-[0.12em] text-muted">
        Estimated local gross flip spread
      </p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">
        {money(result.estimatedGrossFlipSpread)}
      </p>
      <p className="mt-1 text-sm leading-6 text-muted">{result.estimateLabel}</p>
      <p className="mt-2 text-xs leading-5 text-muted">
        {result.census.geographyName} · {result.census.year}. {result.census.source}. ROI
        benchmark: {result.attom.label}.
      </p>
      {result.matchedPublishedMetro && result.publishedMetro ? (
        <p className="mt-2 text-xs leading-5 text-muted">
          Matched published metro {result.publishedMetro.metroName} (
          {result.publishedMetro.reportPeriod}).
        </p>
      ) : null}
      <div className="mt-4">
        <Link
          className="btn btn-primary w-full"
          href={`/contractors?q=${encodeURIComponent(`${result.city}, ${result.stateAbbr}`)}`}
        >
          Find Local Contractors & Suppliers in {result.city}
        </Link>
      </div>
      {result.housingStats ? <HousingStatsGrid stats={result.housingStats} /> : null}
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <a className="btn btn-ghost w-full" href={result.zillowUrl} target="_blank" rel="noreferrer">
          Homes for Sale on Zillow
        </a>
        <a className="btn btn-ghost w-full" href={result.redfinUrl} target="_blank" rel="noreferrer">
          Homes for Sale on Redfin
        </a>
        <Link
          className="btn btn-primary w-full"
          href={calculatorHref(
            result.census.medianHomeValue,
            result.housingStats?.daysOnMarket?.medianDaysOnMarket,
          )}
        >
          Run in Deal Calculator
        </Link>
        <Link
          className="btn btn-ghost w-full sm:col-span-3"
          href={calculatorHref(
            result.census.medianHomeValue,
            result.housingStats?.daysOnMarket?.medianDaysOnMarket,
            true,
          )}
        >
          Worth Your Time? Flip vs. Day Job
        </Link>
      </div>
    </article>
  );
}

function calculatorHref(purchase: number, dom?: number, worth = false) {
  const params = new URLSearchParams();
  params.set("purchase", String(purchase));
  if (dom && Number.isFinite(dom) && dom > 0) {
    params.set("dom", String(Math.round(dom)));
  }
  return `/?${params.toString()}#${worth ? "worth-your-time" : "calculator"}`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-[0.12em] text-muted">{label}</dt>
      <dd className="mt-1 text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
