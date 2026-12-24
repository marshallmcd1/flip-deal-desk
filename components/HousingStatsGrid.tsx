"use client";

import { useEffect, useState } from "react";
import { RecommendedBuilds } from "@/components/RecommendedBuilds";
import { money } from "@/lib/format";
import type { HousingStats } from "@/lib/housing-stats-types";

export function HousingStatsGrid({ stats }: { stats: HousingStats }) {
  const local = stats.local;
  const localPrice = local?.medianHomeValue ?? stats.state.medianHomeValue;
  const localAge = local ?? stats.state;

  return (
    <section className="mt-5 rounded-2xl border border-line bg-white p-4">
      <h3 className="serif text-xl">City & State Housing Stats</h3>
      <p className="mt-1 text-xs leading-5 text-muted">{stats.censusSource}</p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <article className="rounded-xl bg-[#f8f3ea] p-3">
          <p className="text-xs uppercase tracking-[0.12em] text-muted">Median Home Price</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {localPrice ? money(localPrice) : "—"}
          </p>
          <p className="mt-1 text-xs leading-5 text-muted">
            {local
              ? `${local.geographyLevel === "zip" ? "ZIP" : "City"} · ${local.geographyName}`
              : `State · ${stats.state.geographyName}`}
          </p>
          {local ? (
            <p className="mt-2 text-sm">
              State: {stats.state.medianHomeValue ? money(stats.state.medianHomeValue) : "—"}
            </p>
          ) : null}
          <p className="mt-1 text-xs text-muted">
            US: {stats.us.medianHomeValue ? money(stats.us.medianHomeValue) : "—"}
          </p>
        </article>

        <article className="rounded-xl bg-[#f8f3ea] p-3">
          <p className="text-xs uppercase tracking-[0.12em] text-muted">Median House Age</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {formatAge(localAge.medianAgeYears, localAge.medianYearBuilt)}
          </p>
          <p className="mt-1 text-xs leading-5 text-muted">
            {local ? `${local.geographyLevel === "zip" ? "ZIP" : "City"} · ACS B25035` : "State · ACS B25035"}
          </p>
          {local ? (
            <p className="mt-2 text-sm">
              State: {formatAge(stats.state.medianAgeYears, stats.state.medianYearBuilt)}
            </p>
          ) : null}
          <p className="mt-2 text-xs leading-5 text-muted">{stats.ageNote}</p>
        </article>

        <article className="rounded-xl bg-[#f8f3ea] p-3">
          <p className="text-xs uppercase tracking-[0.12em] text-muted">
            Potential Purchase Speed
          </p>
          <p className="mt-2 text-2xl font-semibold">
            {stats.purchaseSpeedLabel || "DOM not published"}
          </p>
          {stats.daysOnMarket ? (
            <p className="mt-1 text-xs leading-5 text-muted">
              {stats.daysOnMarket.geographyLevel}-level median DOM{" "}
              {Math.round(stats.daysOnMarket.medianDaysOnMarket)} days
              {stats.daysOnMarket.activeListingCount != null
                ? ` · ${stats.daysOnMarket.activeListingCount.toLocaleString()} active listings`
                : ""}{" "}
              · {stats.daysOnMarket.geographyName}
            </p>
          ) : null}
          {stats.stateDaysOnMarket && stats.daysOnMarket?.geographyLevel !== "state" ? (
            <p className="mt-1 text-xs leading-5 text-muted">
              State DOM {Math.round(stats.stateDaysOnMarket.medianDaysOnMarket)} days ·{" "}
              {stats.stateDaysOnMarket.geographyName}
            </p>
          ) : null}
          <p className="mt-2 text-sm">ATTOM US flip cycle: {stats.attomFlipDays} days</p>
          <p className="mt-1 text-xs leading-5 text-muted">
            {stats.attomFlipDaysSource}. National, not city-level.
          </p>
          {stats.purchaseSpeedBasis ? (
            <p className="mt-1 text-xs leading-5 text-muted">{stats.purchaseSpeedBasis}.</p>
          ) : null}
          {local?.vacancyRatePct != null ? (
            <p className="mt-1 text-xs leading-5 text-muted">
              Census vacancy {local.vacancyRatePct}% ({local.geographyLevel}-level, B25002)
              {stats.state.vacancyRatePct != null
                ? ` · state ${stats.state.vacancyRatePct}%`
                : ""}
              .
            </p>
          ) : stats.state.vacancyRatePct != null ? (
            <p className="mt-1 text-xs leading-5 text-muted">
              Census state vacancy {stats.state.vacancyRatePct}% (B25002).
            </p>
          ) : null}
        </article>
      </div>
      {stats.recommendedBuilds ? (
        <RecommendedBuilds data={stats.recommendedBuilds} />
      ) : null}
    </section>
  );
}

export function HousingStatsLoader({
  query,
  state,
}: {
  query?: string;
  state?: string;
}) {
  const [stats, setStats] = useState<HousingStats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (state) params.set("state", state);
    let cancelled = false;
    void fetch(`/api/markets/housing?${params.toString()}`)
      .then(async (response) => {
        const data = (await response.json()) as HousingStats & { error?: string };
        if (!response.ok) throw new Error(data.error || "Could not load housing stats.");
        if (!cancelled) setStats(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [query, state]);

  if (error) return <p className="mt-4 text-sm text-[#9b2c2c]">{error}</p>;
  if (!stats) {
    return <p className="mt-4 text-sm text-muted">Loading city and state housing stats…</p>;
  }
  return <HousingStatsGrid stats={stats} />;
}

function formatAge(age: number | null, year: number | null) {
  if (age == null || year == null) return "—";
  return `${age} yrs (median built ${year})`;
}
