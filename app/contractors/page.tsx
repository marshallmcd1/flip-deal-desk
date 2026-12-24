import type { Metadata } from "next";
import { ContractorsExplorer } from "@/components/ContractorsExplorer";
import { isContractorTrade } from "@/lib/contractors-types";

export const metadata: Metadata = {
  title: "Local contractors and suppliers",
  description:
    "Find real local contractors and building suppliers from OpenStreetMap, with Google, Yelp, and BBB review links for any US city or ZIP.",
};

export default async function ContractorsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; trade?: string }>;
}) {
  const params = await searchParams;
  const trade = params.trade && isContractorTrade(params.trade) ? params.trade : "all";
  return <ContractorsExplorer initialQuery={params.q ?? ""} initialTrade={trade} />;
}
