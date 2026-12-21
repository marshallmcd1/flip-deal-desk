import { dbUnavailable, isAdminRequest, unauthorized } from "@/lib/admin";
import { hasDatabase, query } from "@/lib/db";

export async function GET(request: Request) {
  if (!isAdminRequest(request)) return unauthorized();
  if (!hasDatabase()) return dbUnavailable();

  const result = await query(
    `SELECT id, type, payload, submitter_name, submitter_email, status, created_at
     FROM submissions
     WHERE status = 'pending'
     ORDER BY created_at ASC`,
  );
  return Response.json({ submissions: result.rows });
}
