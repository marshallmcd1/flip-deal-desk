import { contractorLookupError, lookupContractors } from "@/lib/contractors";
import { isContractorTrade } from "@/lib/contractors-types";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = url.searchParams.get("q") || "";
  const tradeParam = (url.searchParams.get("trade") || "all").toLowerCase();
  if (!isContractorTrade(tradeParam)) {
    return Response.json(
      { error: "trade must be all, general, roofing, hvac, plumbing, electrical, or supply." },
      { status: 400 },
    );
  }
  try {
    const result = await lookupContractors(query, tradeParam);
    return Response.json(result);
  } catch (error) {
    const mapped = contractorLookupError(error);
    return Response.json({ error: mapped.message }, { status: mapped.status });
  }
}
