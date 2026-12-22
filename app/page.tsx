import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DealCalculator } from "@/components/DealCalculator";
import { HashScroll } from "@/components/HashScroll";
import { NewsletterForm } from "@/components/NewsletterForm";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: {
    absolute: `${SITE_NAME} · Fix-and-flip deal calculator`,
  },
  description:
    "Run a fix-and-flip deal with purchase, ARV, rehab, hard money carry, the 70% rule, cash needed, profit, and ROI.",
};

export default function HomePage() {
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
