import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DealCalculator } from "@/components/DealCalculator";
import { HashScroll } from "@/components/HashScroll";
import { NewsletterForm } from "@/components/NewsletterForm";
import { getFlips, getLenders, getRehabCosts } from "@/lib/entries";
import { displayOrDash, money } from "@/lib/format";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: {
    absolute: `${SITE_NAME} · Fix-and-flip deal calculator`,
  },
  description:
    "Run a fix-and-flip deal with purchase, ARV, rehab, hard money carry, the 70% rule, cash needed, profit, and ROI.",
};

export default async function HomePage() {
  const [lenders, rehab, flips] = await Promise.all([
    getLenders(),
    getRehabCosts(),
    getFlips(),
  ]);

  return (
    <div className="space-y-10">
      <Suspense fallback={<div className="card h-80 animate-pulse" />}>
        <HashScroll />
        <DealCalculator />
      </Suspense>

      <section className="grid gap-3 sm:grid-cols-2">
        <Link href="/markets" className="card tap flex items-center justify-between px-4 py-4 sm:col-span-2">
          <span>
            <span className="block text-sm text-muted">Where and when to flip?</span>
            <span className="serif text-xl">Open Markets & Timing</span>
          </span>
          <span aria-hidden>→</span>
        </Link>
        <Link href="/rehab-costs" className="card tap flex items-center justify-between px-4 py-4">
          <span>
            <span className="block text-sm text-muted">Need a rehab number?</span>
            <span className="serif text-xl">Browse rehab cost benchmarks</span>
          </span>
          <span aria-hidden>→</span>
        </Link>
        <Link href="/lenders" className="card tap flex items-center justify-between px-4 py-4">
          <span>
            <span className="block text-sm text-muted">Need funding?</span>
            <span className="serif text-xl">Compare hard money lenders</span>
          </span>
          <span aria-hidden>→</span>
        </Link>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="serif text-2xl">Lenders on Start up houses</h2>
          <Link href="/lenders" className="text-sm font-semibold text-forest">
            See all {lenders.length}
          </Link>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {lenders.slice(0, 3).map((lender) => (
            <article key={lender.slug} className="card p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="serif text-xl">{lender.name}</h3>
                {lender.featured ? (
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gold">
                    Featured
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-sm text-muted">{displayOrDash(lender.rateRange)}</p>
              <p className="mt-1 text-sm">{displayOrDash(lender.maxLtc)}</p>
            </article>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="serif text-2xl">Rehab benchmarks</h2>
          <Link href="/rehab-costs" className="text-sm font-semibold text-forest">
            See all {rehab.length}
          </Link>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {rehab.slice(0, 3).map((item) => (
            <article key={item.slug} className="card p-4">
              <p className="text-xs uppercase tracking-[0.12em] text-muted">{item.metro}</p>
              <h3 className="serif mt-1 text-xl">{item.title}</h3>
              <p className="mt-2 font-semibold tabular-nums">
                {item.lowCost === item.highCost
                  ? money(item.lowCost)
                  : `${money(item.lowCost)} – ${money(item.highCost)}`}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="serif text-2xl">Real flip breakdowns</h2>
          <Link href="/flips" className="text-sm font-semibold text-forest">
            See all {flips.length}
          </Link>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {flips.slice(0, 3).map((item) => (
            <article key={item.slug} className="card p-4">
              <p className="text-xs uppercase tracking-[0.12em] text-muted">
                {item.city}, {item.state}
              </p>
              <h3 className="serif mt-1 text-xl">{item.title}</h3>
              <p className="mt-2 text-sm text-muted">
                Bought {money(item.purchasePrice)} · sold {money(item.salePrice)}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="serif text-2xl">Start up houses Tuesday picks</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
          Five sourced items: a lender note, a rehab range, and a flip lesson.
        </p>
        <div className="mt-4 max-w-xl">
          <NewsletterForm source="home" />
        </div>
      </section>
    </div>
  );
}
