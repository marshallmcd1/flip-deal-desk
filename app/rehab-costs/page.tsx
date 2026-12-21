import type { Metadata } from "next";
import { RehabDirectory } from "@/components/DirectoryBrowsers";
import { getRehabCosts } from "@/lib/entries";
import { getSeed } from "@/lib/seed";

export const metadata: Metadata = {
  title: "Rehab cost benchmarks",
  description:
    "Search sourced fix-and-flip rehab cost ranges by category and metro, then plug a benchmark into the deal calculator.",
};

export default async function RehabCostsPage() {
  const items = await getRehabCosts();
  const seed = getSeed();

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-forest">
        Rehab costs
      </p>
      <h1 className="serif mt-1 text-3xl sm:text-4xl">Sourced rehab benchmarks</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        {items.length} real line items with low/high ranges, scope notes, and source
        links. {seed.notes}
      </p>
      <div className="mt-6">
        <RehabDirectory items={items} />
      </div>
    </div>
  );
}
