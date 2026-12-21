import { query, withDb } from "@/lib/db";
import { seedCounts } from "@/lib/seed";
import type { SiteStats } from "@/lib/types";

export async function getPublicStats(): Promise<SiteStats> {
  const fallbackCounts = seedCounts();
  const fallback: SiteStats = {
    pageviews: 0,
    subscribers: 0,
    entries: fallbackCounts.entries,
    lenders: fallbackCounts.lenders,
    rehabCosts: fallbackCounts.rehabCosts,
    flips: fallbackCounts.flips,
  };

  return withDb(fallback, async () => {
    const [pageviews, signups, entries] = await Promise.all([
      query<{ count: string }>("SELECT COUNT(*)::text AS count FROM pageviews"),
      query<{ count: string }>("SELECT COUNT(*)::text AS count FROM signups"),
      query<{ type: string; count: string }>(
        "SELECT type, COUNT(*)::text AS count FROM entries WHERE published = TRUE GROUP BY type",
      ),
    ]);
    const byType = Object.fromEntries(
      entries.rows.map((row) => [row.type, Number(row.count)]),
    );
    const lenders = byType.lender || fallback.lenders;
    const rehabCosts = byType.rehab_cost || fallback.rehabCosts;
    const flips = byType.flip || fallback.flips;
    return {
      pageviews: Number(pageviews.rows[0]?.count || 0),
      subscribers: Number(signups.rows[0]?.count || 0),
      entries: lenders + rehabCosts + flips,
      lenders,
      rehabCosts,
      flips,
    };
  }, "/sponsor");
}
