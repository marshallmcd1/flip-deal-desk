import type { Metadata } from "next";
import { LenderDirectory } from "@/components/DirectoryBrowsers";
import { getLenders } from "@/lib/entries";
import { getSeed } from "@/lib/seed";

export const metadata: Metadata = {
  title: "Hard money lenders",
  description:
    "Compare sourced hard money and fix-and-flip lenders by state, experience, rates, points, LTC, LTV, and days to close.",
};

export default async function LendersPage() {
  const lenders = await getLenders();
  const seed = getSeed();

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-forest">
        Lenders
      </p>
      <h1 className="serif mt-1 text-3xl sm:text-4xl">Hard money & fix-and-flip lenders</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        {lenders.length} sourced lenders. {seed.notes}
      </p>
      <div className="mt-6">
        <LenderDirectory lenders={lenders} />
      </div>
    </div>
  );
}
