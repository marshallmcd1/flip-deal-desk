import { dbUnavailable, isAdminRequest, unauthorized } from "@/lib/admin";
import { hasDatabase, query } from "@/lib/db";

export async function GET(request: Request) {
  if (!isAdminRequest(request)) return unauthorized();
  if (!hasDatabase()) return dbUnavailable();

  const [pageviews, signups, entries, pending, clicks, errors] = await Promise.all([
    query<{ count: string }>("SELECT COUNT(*)::text AS count FROM pageviews"),
    query<{ count: string }>("SELECT COUNT(*)::text AS count FROM signups"),
    query<{ type: string; count: string }>(
      "SELECT type, COUNT(*)::text AS count FROM entries GROUP BY type",
    ),
    query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM submissions WHERE status = 'pending'",
    ),
    query<{ count: string }>("SELECT COUNT(*)::text AS count FROM sponsor_clicks"),
    query(
      `SELECT id, message, path, created_at FROM errors ORDER BY created_at DESC LIMIT 20`,
    ),
  ]);

  return Response.json({
    pageviews: Number(pageviews.rows[0]?.count || 0),
    signups: Number(signups.rows[0]?.count || 0),
    entriesByType: Object.fromEntries(
      entries.rows.map((row) => [row.type, Number(row.count)]),
    ),
    pendingSubmissions: Number(pending.rows[0]?.count || 0),
    sponsorClicks: Number(clicks.rows[0]?.count || 0),
    recentErrors: errors.rows,
  });
}
