import { hasDatabase, logError, query } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { path?: string; referrer?: string | null };
    const path = (body.path || "/").slice(0, 300);
    if (hasDatabase()) {
      await query(
        `INSERT INTO pageviews (path, referrer, user_agent) VALUES ($1, $2, $3)`,
        [path, body.referrer ?? null, request.headers.get("user-agent")],
      );
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    const err = error as Error;
    await logError(err.message, "/api/pageview", err.stack);
    return new Response(null, { status: 204 });
  }
}
