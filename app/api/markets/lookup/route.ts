import { LookupError, lookupMarket } from "@/lib/market-lookup";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") || "";
  try {
    const result = await lookupMarket(query);
    return Response.json(result);
  } catch (error) {
    if (error instanceof LookupError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    const message = error instanceof Error ? error.message : "Lookup failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
