import type { Metadata } from "next";
import { FlipDirectory } from "@/components/DirectoryBrowsers";
import { getFlips } from "@/lib/entries";

export const metadata: Metadata = {
  title: "Flip breakdowns",
  description:
    "Real fix-and-flip case studies with purchase price, rehab cost, sale price, gross spread, reported profit, and the lesson.",
};

export default async function FlipsPage() {
  const items = await getFlips();

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-forest">
        Flip breakdowns
      </p>
      <h1 className="serif mt-1 text-3xl sm:text-4xl">Real deals, with the lesson attached</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        {items.length} sourced case studies. Figures are as published; null means the
        source did not state a number.
      </p>
      <div className="mt-6">
        <FlipDirectory items={items} />
      </div>
    </div>
  );
}
