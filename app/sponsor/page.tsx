import type { Metadata } from "next";
import { SponsorInquiryForm } from "@/components/SponsorInquiryForm";
import { getPublicStats } from "@/lib/stats";

export const metadata: Metadata = {
  title: "Sponsor Start up houses",
  description:
    "Sponsor packages for the Start up houses site banner, weekly newsletter, and featured lender listings.",
};

export default async function SponsorPage() {
  const stats = await getPublicStats();

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-forest">
          Sponsor
        </p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl">Reach flippers while they underwrite</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Live site stats, two simple packages, and a direct inquiry. No checkout on
          this page.
        </p>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        <Stat label="Pageviews" value={stats.pageviews.toLocaleString()} />
        <Stat label="Subscribers" value={stats.subscribers.toLocaleString()} />
        <Stat label="Database entries" value={stats.entries.toLocaleString()} />
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <article className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">Weekly</p>
          <h2 className="serif mt-1 text-2xl">$150 / week</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Site banner plus a weekly newsletter slot. Clicks route through a tracked
            sponsor link.
          </p>
        </article>
        <article className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">Monthly</p>
          <h2 className="serif mt-1 text-2xl">$99 / month</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Featured lender listing with a Featured badge in the directory.
          </p>
        </article>
      </section>

      <SponsorInquiryForm />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card px-4 py-4">
      <p className="text-xs uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}
