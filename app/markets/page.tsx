import type { Metadata } from "next";
import { MarketsExplorer } from "@/components/MarketsExplorer";
import { marketsData } from "@/lib/markets";

export const metadata: Metadata = {
  title: "Markets & timing",
  description:
    "Search any US city or ZIP, compare sourced flipping ROI, neighborhood picks, live home searches, and ATTOM buy/sell seasonality.",
};

export default function MarketsPage() {
  return <MarketsExplorer data={marketsData} />;
}
