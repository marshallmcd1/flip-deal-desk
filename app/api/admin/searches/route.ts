import { dbUnavailable, isAdminRequest, unauthorized } from "@/lib/admin";
import { hasDatabase, query } from "@/lib/db";

export async function GET(request: Request) {
  if (!isAdminRequest(request)) return unauthorized();
  if (!hasDatabase()) return dbUnavailable();

  const result = await query(
    `SELECT page, query, COUNT(*)::int AS count, MAX(created_at) AS last_seen
     FROM zero_result_searches
     GROUP BY page, query
     ORDER BY count DESC, last_seen DESC
     LIMIT 50`,
  );
  return Response.json({ searches: result.rows });
}
