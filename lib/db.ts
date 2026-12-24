import { readFile } from "node:fs/promises";
import path from "node:path";
import { Pool, type QueryResultRow } from "pg";
import { seedFlips, seedLenders, seedRehabCosts } from "@/lib/seed";
import { HOUSE_SPONSOR } from "@/lib/site";

let pool: Pool | null = null;
let initPromise: Promise<boolean> | null = null;

export function databaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

export function hasDatabase() {
  return Boolean(databaseUrl());
}

export function getPool() {
  const url = databaseUrl();
  if (!url) return null;
  if (!pool) {
    pool = new Pool({
      connectionString: url,
      max: 5,
      ssl: url.includes("localhost") || url.includes("127.0.0.1")
        ? undefined
        : { rejectUnauthorized: false },
    });
  }
  return pool;
}

export async function query<T extends QueryResultRow>(
  text: string,
  params: unknown[] = [],
) {
  const db = getPool();
  if (!db) {
    throw new Error("Database is not configured");
  }
  await ensureDb();
  return db.query<T>(text, params);
}

export async function logError(message: string, pathName?: string, stack?: string) {
  if (!hasDatabase()) return;
  try {
    const db = getPool();
    if (!db) return;
    await db.query(
      "INSERT INTO errors (message, path, stack) VALUES ($1, $2, $3)",
      [message.slice(0, 2000), pathName ?? null, stack?.slice(0, 4000) ?? null],
    );
  } catch {
    // Avoid recursive logging failures.
  }
}

async function runSchema(db: Pool) {
  const schemaPath = path.join(process.cwd(), "db", "schema.sql");
  const sql = await readFile(schemaPath, "utf8");
  await db.query(sql);
}

async function seedEntries(db: Pool) {
  const existing = await db.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM entries",
  );
  if (Number(existing.rows[0]?.count || 0) > 0) return;

  for (const lender of seedLenders()) {
    await db.query(
      `INSERT INTO entries (type, slug, data, featured, published)
       VALUES ('lender', $1, $2::jsonb, $3, TRUE)
       ON CONFLICT (slug) DO NOTHING`,
      [lender.slug, JSON.stringify(lender), Boolean(lender.featured)],
    );
  }
  for (const item of seedRehabCosts()) {
    await db.query(
      `INSERT INTO entries (type, slug, data, featured, published)
       VALUES ('rehab_cost', $1, $2::jsonb, FALSE, TRUE)
       ON CONFLICT (slug) DO NOTHING`,
      [item.slug, JSON.stringify(item)],
    );
  }
  for (const item of seedFlips()) {
    await db.query(
      `INSERT INTO entries (type, slug, data, featured, published)
       VALUES ('flip', $1, $2::jsonb, FALSE, TRUE)
       ON CONFLICT (slug) DO NOTHING`,
      [item.slug, JSON.stringify(item)],
    );
  }
}

async function seedSponsor(db: Pool) {
  await db.query(
    `INSERT INTO sponsor_weeks (slug, name, tagline, target_url, active, week_start)
     VALUES ($1, $2, $3, $4, TRUE, CURRENT_DATE)
     ON CONFLICT (slug) DO UPDATE SET
       name = CASE WHEN sponsor_weeks.name = 'Flip Deal Desk' THEN EXCLUDED.name ELSE sponsor_weeks.name END,
       tagline = CASE WHEN sponsor_weeks.tagline = 'Reach active flippers — sponsor this week''s desk' THEN EXCLUDED.tagline ELSE sponsor_weeks.tagline END`,
    [
      HOUSE_SPONSOR.slug,
      HOUSE_SPONSOR.name,
      HOUSE_SPONSOR.tagline,
      HOUSE_SPONSOR.targetUrl,
    ],
  );
}

export async function ensureDb() {
  if (!hasDatabase()) return false;
  if (!initPromise) {
    initPromise = (async () => {
      const db = getPool();
      if (!db) return false;
      try {
        await runSchema(db);
        await seedEntries(db);
        await seedSponsor(db);
        return true;
      } catch (error) {
        initPromise = null;
        const err = error as Error;
        console.error("Database init failed:", err.message);
        return false;
      }
    })();
  }
  return initPromise;
}

export async function withDb<T>(
  fallback: T,
  fn: () => Promise<T>,
  pathName?: string,
): Promise<T> {
  if (!hasDatabase()) return fallback;
  try {
    const ready = await ensureDb();
    if (!ready) return fallback;
    return await fn();
  } catch (error) {
    const err = error as Error;
    await logError(err.message, pathName, err.stack);
    return fallback;
  }
}
