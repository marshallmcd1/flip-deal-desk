import { hasDatabase, logError, query } from "@/lib/db";

const PAGES = new Set(["/lenders", "/rehab-costs", "/flips"]);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      page?: string;
      query?: string;
      filters?: Record<string, string>;
    };
    const page = body.page || "";
    if (!PAGES.has(page)) {
      return Response.json({ error: "Unknown page" }, { status: 400 });
    }
    if (hasDatabase()) {
      await query(
        `INSERT INTO zero_result_searches (page, query, filters) VALUES ($1, $2, $3::jsonb)`,
        [page, (body.query || "").slice(0, 200), JSON.stringify(body.filters || {})],
      );
    }
    return Response.json({ ok: true });
  } catch (error) {
    const err = error as Error;
    await logError(err.message, "/api/search-log", err.stack);
    return Response.json({ ok: true });
  }
}
