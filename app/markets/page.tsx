import type { Metadata } from "next";
import { MarketsExplorer } from "@/components/MarketsExplorer";
import { marketsData } from "@/lib/markets";

export const metadata: Metadata = {
  title: "Markets & timing",
  description:
    "Compare sourced city and state flipping ROI, neighborhood flip picks, live home searches, and ATTOM buy/sell seasonality.",
};

export default function MarketsPage() {
  return <MarketsExplorer data={marketsData} />;
}
