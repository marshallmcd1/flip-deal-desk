import { getStateHousingStats } from "@/lib/housing-stats";
import { lookupMarket, LookupError } from "@/lib/market-lookup";
import { stateAbbrFromName } from "@/lib/states";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = url.searchParams.get("q");
  const state = url.searchParams.get("state");

  try {
    if (query) {
      const lookup = await lookupMarket(query);
      return Response.json(lookup.housingStats);
    }
    if (state) {
      const abbr = stateAbbrFromName(state);
      if (!abbr) {
        return Response.json({ error: "Unknown state." }, { status: 400 });
      }
      const stats = await getStateHousingStats(abbr);
      return Response.json(stats);
    }
    return Response.json(
      { error: "Provide q for a city/ZIP or state for a state lookup." },
      { status: 400 },
    );
  } catch (error) {
    if (error instanceof LookupError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    const message = error instanceof Error ? error.message : "Housing stats failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
