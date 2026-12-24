import { query, withDb } from "@/lib/db";
import { seedFlips, seedLenders, seedRehabCosts } from "@/lib/seed";
import type { FlipBreakdown, Lender, RehabCost } from "@/lib/types";

export {
  lenderMatchesExperience,
  lenderMatchesState,
  matchesQuery,
} from "@/lib/filters";

type EntryRow = {
  slug: string;
  data: Lender | RehabCost | FlipBreakdown;
  featured: boolean;
};

export async function getLenders(): Promise<Lender[]> {
  return withDb(seedLenders(), async () => {
    const result = await query<EntryRow>(
      `SELECT slug, data, featured FROM entries
       WHERE type = 'lender' AND published = TRUE
       ORDER BY featured DESC, id ASC`,
    );
    if (result.rows.length === 0) return seedLenders();
    return result.rows.map((row) => ({
      ...(row.data as Lender),
      slug: row.slug,
      featured: row.featured,
    }));
  }, "/lenders");
}

export async function getRehabCosts(): Promise<RehabCost[]> {
  return withDb(seedRehabCosts(), async () => {
    const result = await query<EntryRow>(
      `SELECT slug, data, featured FROM entries
       WHERE type = 'rehab_cost' AND published = TRUE
       ORDER BY id ASC`,
    );
    if (result.rows.length === 0) return seedRehabCosts();
    return result.rows.map((row) => ({
      ...(row.data as RehabCost),
      slug: row.slug,
    }));
  }, "/rehab-costs");
}

export async function getFlips(): Promise<FlipBreakdown[]> {
  return withDb(seedFlips(), async () => {
    const result = await query<EntryRow>(
      `SELECT slug, data, featured FROM entries
       WHERE type = 'flip' AND published = TRUE
       ORDER BY id ASC`,
    );
    if (result.rows.length === 0) return seedFlips();
    return result.rows.map((row) => ({
      ...(row.data as FlipBreakdown),
      slug: row.slug,
    }));
  }, "/flips");
}
