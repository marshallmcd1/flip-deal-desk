"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ZeroResultLogger } from "@/components/ZeroResultLogger";
import {
  lenderMatchesExperience,
  lenderMatchesState,
  matchesQuery,
} from "@/lib/filters";
import { displayOrDash, money } from "@/lib/format";
import { US_STATES } from "@/lib/site";
import type { FlipBreakdown, Lender, RehabCost } from "@/lib/types";

export function LenderDirectory({ lenders }: { lenders: Lender[] }) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [experience, setExperience] = useState("");

  const results = useMemo(() => {
    return lenders.filter((lender) => {
      const haystack = [
        lender.name,
        lender.statesServed,
        lender.rateRange,
        lender.points,
        lender.notes,
        lender.minExperience,
        lender.loanRange,
      ]
        .filter(Boolean)
        .join(" ");
      return (
        matchesQuery(haystack, query) &&
        lenderMatchesState(lender, state) &&
        lenderMatchesExperience(lender, experience)
      );
    });
  }, [lenders, query, state, experience]);

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        <input
          className="field"
          placeholder="Search lenders"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select className="field" value={state} onChange={(event) => setState(event.target.value)}>
          <option value="">All states</option>
          {US_STATES.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
        <select
          className="field"
          value={experience}
          onChange={(event) => setExperience(event.target.value)}
        >
          <option value="">Any experience</option>
          <option value="beginner">Beginner-friendly</option>
          <option value="experienced">Experience-weighted</option>
        </select>
      </div>
      <p className="mt-3 text-sm text-muted">{results.length} lenders</p>
      <ZeroResultLogger
        page="/lenders"
        query={query}
        filters={{ state, experience }}
        resultCount={results.length}
      />
      <div className="mt-4 grid gap-4">
        {results.map((lender) => (
          <article key={lender.slug || lender.name} className="card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="serif text-2xl">{lender.name}</h2>
                <p className="text-sm text-muted">{lender.statesServed}</p>
              </div>
              {lender.featured ? (
                <span className="rounded-full bg-[#efe6d4] px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-gold">
                  Featured
                </span>
              ) : null}
            </div>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Rate" value={displayOrDash(lender.rateRange)} />
              <Stat label="Points" value={displayOrDash(lender.points)} />
              <Stat label="Max LTC" value={displayOrDash(lender.maxLtc)} />
              <Stat label="Max LTV" value={displayOrDash(lender.maxLtv)} />
              <Stat label="Days to close" value={displayOrDash(lender.daysToClose)} />
              <Stat label="Loan range" value={displayOrDash(lender.loanRange)} />
              <Stat label="Experience" value={displayOrDash(lender.minExperience)} />
            </dl>
            {lender.notes ? <p className="mt-3 text-sm leading-6 text-muted">{lender.notes}</p> : null}
            <div className="mt-4 flex flex-wrap gap-3 text-sm">
              <a className="font-semibold text-forest underline-offset-2 hover:underline" href={lender.websiteUrl} target="_blank" rel="noreferrer">
                Lender site
              </a>
              <a className="text-muted underline-offset-2 hover:underline" href={lender.sourceUrl} target="_blank" rel="noreferrer">
                Source
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function RehabDirectory({ items }: { items: RehabCost[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [metro, setMetro] = useState("");
  const categories = useMemo(
    () => Array.from(new Set(items.map((item) => item.category))).sort(),
    [items],
  );
  const metros = useMemo(
    () => Array.from(new Set(items.map((item) => item.metro))).sort(),
    [items],
  );

  const results = useMemo(() => {
    return items.filter((item) => {
      const haystack = [item.title, item.category, item.metro, item.scopeNotes, item.unit].join(" ");
      return (
        matchesQuery(haystack, query) &&
        (!category || item.category === category) &&
        (!metro || item.metro === metro)
      );
    });
  }, [items, query, category, metro]);

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        <input
          className="field"
          placeholder="Search rehab costs"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select className="field" value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="">All categories</option>
          {categories.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <select className="field" value={metro} onChange={(event) => setMetro(event.target.value)}>
          <option value="">All metros</option>
          {metros.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>
      <p className="mt-3 text-sm text-muted">{results.length} benchmarks</p>
      <ZeroResultLogger
        page="/rehab-costs"
        query={query}
        filters={{ category, metro }}
        resultCount={results.length}
      />
      <div className="mt-4 grid gap-4">
        {results.map((item) => {
          const plug = Math.round((item.lowCost + item.highCost) / 2);
          const range =
            item.lowCost === item.highCost
              ? money(item.lowCost, item.lowCost < 20 ? 2 : 0)
              : `${money(item.lowCost, item.lowCost < 20 ? 2 : 0)} – ${money(item.highCost, item.highCost < 20 ? 2 : 0)}`;
          return (
            <article key={item.slug || item.title} className="card p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest">
                    {item.category} · {item.metro}
                  </p>
                  <h2 className="serif mt-1 text-2xl">{item.title}</h2>
                </div>
                <p className="text-xl font-semibold tabular-nums">{range}</p>
              </div>
              <p className="mt-1 text-sm text-muted">{item.unit}</p>
              <p className="mt-3 text-sm leading-6 text-muted">{item.scopeNotes}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {item.unit.includes("sq ft") ? (
                  <span className="text-sm text-muted">Per-square-foot range — enter a total in the calculator.</span>
                ) : (
                  <Link href={`/?rehab=${plug}#calculator`} className="btn btn-primary">
                    Plug {money(plug)} into calculator
                  </Link>
                )}
                <a className="btn btn-ghost" href={item.sourceUrl} target="_blank" rel="noreferrer">
                  Source
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function FlipDirectory({ items }: { items: FlipBreakdown[] }) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const states = useMemo(
    () => Array.from(new Set(items.map((item) => item.state))).sort(),
    [items],
  );

  const results = useMemo(() => {
    return items.filter((item) => {
      const haystack = [item.title, item.city, item.state, item.propertyType, item.summary, item.lesson].join(" ");
      return matchesQuery(haystack, query) && (!state || item.state === state);
    });
  }, [items, query, state]);

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          className="field"
          placeholder="Search flip breakdowns"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select className="field" value={state} onChange={(event) => setState(event.target.value)}>
          <option value="">All states</option>
          {states.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>
      <p className="mt-3 text-sm text-muted">{results.length} flips</p>
      <ZeroResultLogger
        page="/flips"
        query={query}
        filters={{ state }}
        resultCount={results.length}
      />
      <div className="mt-4 grid gap-4">
        {results.map((item) => (
          <article key={item.slug || item.title} className="card p-4 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest">
              {item.city}, {item.state} · {item.propertyType}
            </p>
            <h2 className="serif mt-1 text-2xl">{item.title}</h2>
            <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
              <Stat label="Purchase" value={money(item.purchasePrice)} />
              <Stat label="Rehab" value={money(item.rehabCost)} />
              <Stat label="Sale" value={money(item.salePrice)} />
              <Stat label="Gross spread" value={money(item.grossSpread)} />
              <Stat
                label="Reported net"
                value={item.profitAsReported === null ? "Not stated" : money(item.profitAsReported)}
              />
            </dl>
            <p className="mt-3 text-sm leading-6 text-muted">{item.summary}</p>
            <p className="mt-2 text-sm leading-6">
              <span className="font-semibold">Lesson: </span>
              {item.lesson}
            </p>
            <a className="mt-3 inline-block text-sm font-semibold text-forest underline-offset-2 hover:underline" href={item.sourceUrl} target="_blank" rel="noreferrer">
              Source
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-[0.12em] text-muted">{label}</dt>
      <dd className="mt-1 text-sm font-semibold leading-5">{value}</dd>
    </div>
  );
}
