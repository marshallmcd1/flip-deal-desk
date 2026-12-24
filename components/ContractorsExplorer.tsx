"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import type { ContractorLookupResult, ContractorTrade } from "@/lib/contractors-types";

const EXAMPLES = ["Manitowoc, WI", "Milwaukee, WI", "Pittsburgh, PA"];
const TRADES: Array<{ id: ContractorTrade; label: string }> = [
  { id: "all", label: "All" },
  { id: "general", label: "General" },
  { id: "roofing", label: "Roofing" },
  { id: "hvac", label: "HVAC" },
  { id: "plumbing", label: "Plumbing" },
  { id: "electrical", label: "Electrical" },
  { id: "supply", label: "Suppliers" },
];

export function ContractorsExplorer({
  initialQuery,
  initialTrade,
}: {
  initialQuery: string;
  initialTrade: ContractorTrade;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [trade, setTrade] = useState<ContractorTrade>(initialTrade);
  const [status, setStatus] = useState<"idle" | "loading" | "error">(
    initialQuery ? "loading" : "idle",
  );
  const [error, setError] = useState("");
  const [result, setResult] = useState<ContractorLookupResult | null>(null);

  useEffect(() => {
    if (!initialQuery) return;
    void runSearch(initialQuery, initialTrade);
    // Load the prefilled city from /markets once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runSearch(nextQuery: string, nextTrade: ContractorTrade) {
    const q = nextQuery.trim();
    if (!q) {
      setStatus("error");
      setError("Enter a US city, town, or 5-digit ZIP code.");
      return;
    }
    setQuery(q);
    setTrade(nextTrade);
    setStatus("loading");
    setError("");
    try {
      const params = new URLSearchParams({ q, trade: nextTrade });
      const response = await fetch(`/api/contractors/lookup?${params.toString()}`);
      const data = (await response.json()) as ContractorLookupResult & { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not look up that place.");
      setResult(data);
      setStatus("idle");
      const nextUrl = `/contractors?${params.toString()}`;
      window.history.replaceState(null, "", nextUrl);
    } catch (err) {
      setResult(null);
      setStatus("error");
      setError(err instanceof Error ? err.message : "Could not look up that place.");
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void runSearch(query, trade);
  }

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-forest">
        Local pros
      </p>
      <h1 className="serif mt-1 text-3xl sm:text-4xl">Local contractors & suppliers</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
        Search any US city or ZIP. Business names, phones, websites, and addresses
        come from OpenStreetMap when those fields exist. Missing contact details are
        left blank. Review buttons open live Google and Yelp results.
      </p>

      <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-2 sm:flex-row">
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
            onClick={() => void runSearch(example, trade)}
          >
            {example}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {TRADES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`btn ${trade === item.id ? "btn-primary" : "btn-ghost"}`}
            onClick={() => {
              setTrade(item.id);
              if (result) {
                const params = new URLSearchParams({ q: result.query, trade: item.id });
                window.history.replaceState(null, "", `/contractors?${params.toString()}`);
              }
              if (query.trim()) void runSearch(query, item.id);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm">
        <Link href="/submit" className="font-semibold text-forest underline-offset-2 hover:underline">
          Recommend a Local Contractor
        </Link>
      </p>

      {error ? <p className="mt-3 text-sm text-[#9b2c2c]">{error}</p> : null}
      {status === "loading" ? (
        <p className="mt-4 text-sm text-muted">Looking up local contractors and suppliers…</p>
      ) : null}
      {result ? <Results result={result} /> : null}
    </div>
  );
}

function Results({ result }: { result: ContractorLookupResult }) {
  return (
    <section className="mt-6">
      <h2 className="serif text-2xl">
        {result.city}, {result.stateAbbr}
      </h2>
      <p className="mt-1 text-xs leading-5 text-muted">
        {result.businesses.length} named OpenStreetMap listings within {result.radiusKm} km.
        Geocoded with {result.geocodeSource}.
      </p>
      {result.fallbackNote ? (
        <p className="mt-3 rounded-xl border border-line bg-white px-3 py-2 text-sm leading-6">
          {result.fallbackNote}
        </p>
      ) : null}

      <div className="mt-4 grid gap-3">
        {result.businesses.map((business) => (
          <article key={business.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="text-lg font-semibold">{business.name}</h3>
              <span className="rounded-full bg-[#f8f3ea] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-forest">
                {business.trade}
              </span>
            </div>
            <p className="mt-2 text-sm text-muted">{business.distanceMiles} miles from city center</p>
            {business.address ? <p className="mt-1 text-sm">{business.address}</p> : null}
            <div className="mt-3 flex flex-wrap gap-2">
              {business.phone && business.phoneHref ? (
                <a className="btn btn-primary" href={business.phoneHref}>
                  {business.phone}
                </a>
              ) : null}
              {business.website ? (
                <a className="btn btn-ghost" href={business.website} target="_blank" rel="noreferrer">
                  Website
                </a>
              ) : null}
              <a className="btn btn-ghost" href={business.googleReviewsUrl} target="_blank" rel="noreferrer">
                Check Google Reviews
              </a>
              <a className="btn btn-ghost" href={business.yelpReviewsUrl} target="_blank" rel="noreferrer">
                Yelp Reviews
              </a>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-6">
        <h3 className="serif text-xl">Top-rated local pros</h3>
        <p className="mt-1 text-sm leading-6 text-muted">
          These directories open live rated listings for {result.city}, {result.stateAbbr}.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {result.directories.map((directory) => (
            <a
              key={directory.name}
              className="btn btn-ghost w-full"
              href={directory.url}
              target="_blank"
              rel="noreferrer"
            >
              {directory.name}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
