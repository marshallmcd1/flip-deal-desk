import { readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url) {
  console.error("Set DATABASE_URL or POSTGRES_URL before running db:init.");
  process.exit(1);
}

const pool = new pg.Pool({
  connectionString: url,
  ssl: url.includes("localhost") || url.includes("127.0.0.1")
    ? undefined
    : { rejectUnauthorized: false },
});

const schema = await readFile(path.join(process.cwd(), "db", "schema.sql"), "utf8");
await pool.query(schema);
console.log("Schema applied. Start the app once to seed entries from data/seed.json.");
await pool.end();
