import { query, withDb } from "@/lib/db";
import { HOUSE_SPONSOR } from "@/lib/site";
import type { SponsorWeek } from "@/lib/types";

type SponsorRow = {
  id: number;
  slug: string;
  name: string;
  tagline: string | null;
  target_url: string;
  active: boolean;
  week_start: string | Date | null;
};

function mapSponsor(row: SponsorRow): SponsorWeek {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    targetUrl: row.target_url,
    active: row.active,
    weekStart: row.week_start
      ? new Date(row.week_start).toISOString().slice(0, 10)
      : null,
  };
}

export async function getActiveSponsor(): Promise<SponsorWeek> {
  return withDb(HOUSE_SPONSOR, async () => {
    const result = await query<SponsorRow>(
      `SELECT id, slug, name, tagline, target_url, active, week_start
       FROM sponsor_weeks
       WHERE active = TRUE
       ORDER BY week_start DESC NULLS LAST, id DESC
       LIMIT 1`,
    );
    return result.rows[0] ? mapSponsor(result.rows[0]) : HOUSE_SPONSOR;
  }, "/");
}

export async function getSponsorBySlug(slug: string): Promise<SponsorWeek | null> {
  if (slug === HOUSE_SPONSOR.slug) {
    const fromDb = await withDb<SponsorWeek | null>(HOUSE_SPONSOR, async () => {
      const result = await query<SponsorRow>(
        `SELECT id, slug, name, tagline, target_url, active, week_start
         FROM sponsor_weeks WHERE slug = $1 LIMIT 1`,
        [slug],
      );
      return result.rows[0] ? mapSponsor(result.rows[0]) : HOUSE_SPONSOR;
    }, `/go/${slug}`);
    return fromDb;
  }

  return withDb<SponsorWeek | null>(null, async () => {
    const result = await query<SponsorRow>(
      `SELECT id, slug, name, tagline, target_url, active, week_start
       FROM sponsor_weeks WHERE slug = $1 LIMIT 1`,
      [slug],
    );
    return result.rows[0] ? mapSponsor(result.rows[0]) : null;
  }, `/go/${slug}`);
}

export async function listSponsors(): Promise<SponsorWeek[]> {
  const result = await query<SponsorRow>(
    `SELECT id, slug, name, tagline, target_url, active, week_start
     FROM sponsor_weeks
     ORDER BY active DESC, week_start DESC NULLS LAST, id DESC`,
  );
  return result.rows.map(mapSponsor);
}
