import { dbUnavailable, isAdminRequest, unauthorized } from "@/lib/admin";
import { hasDatabase, query } from "@/lib/db";
import { listSponsors } from "@/lib/sponsors";

export async function GET(request: Request) {
  if (!isAdminRequest(request)) return unauthorized();
  if (!hasDatabase()) return dbUnavailable();
  const sponsors = await listSponsors();
  return Response.json({ sponsors });
}

export async function POST(request: Request) {
  if (!isAdminRequest(request)) return unauthorized();
  if (!hasDatabase()) return dbUnavailable();

  const body = (await request.json()) as {
    slug?: string;
    name?: string;
    tagline?: string;
    target_url?: string;
    targetUrl?: string;
    active?: boolean;
    week_start?: string;
    weekStart?: string;
  };

  const slug = (body.slug || "").trim().toLowerCase();
  const name = (body.name || "").trim();
  const targetUrl = (body.target_url || body.targetUrl || "").trim();
  if (!slug || !name || !targetUrl) {
    return Response.json(
      { error: "slug, name, and target_url are required." },
      { status: 400 },
    );
  }

  if (body.active) {
    await query(`UPDATE sponsor_weeks SET active = FALSE WHERE slug <> $1`, [slug]);
  }

  await query(
    `INSERT INTO sponsor_weeks (slug, name, tagline, target_url, active, week_start, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW())
     ON CONFLICT (slug) DO UPDATE SET
       name = EXCLUDED.name,
       tagline = EXCLUDED.tagline,
       target_url = EXCLUDED.target_url,
       active = EXCLUDED.active,
       week_start = EXCLUDED.week_start,
       updated_at = NOW()`,
    [
      slug,
      name,
      body.tagline || null,
      targetUrl,
      Boolean(body.active),
      body.week_start || body.weekStart || null,
    ],
  );

  const sponsors = await listSponsors();
  return Response.json({ ok: true, sponsors });
}
