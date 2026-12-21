import { dbUnavailable, isAdminRequest, unauthorized } from "@/lib/admin";
import { hasDatabase, query } from "@/lib/db";
import { slugify } from "@/lib/format";

type SubmissionRow = {
  id: number;
  type: "flip" | "rehab_cost" | "lender";
  payload: Record<string, unknown>;
  status: string;
};

export async function POST(request: Request) {
  if (!isAdminRequest(request)) return unauthorized();
  if (!hasDatabase()) return dbUnavailable();

  const body = (await request.json()) as {
    id?: number;
    action?: "approve" | "reject";
  };
  if (!body.id || (body.action !== "approve" && body.action !== "reject")) {
    return Response.json({ error: "Provide id and action." }, { status: 400 });
  }

  const existing = await query<SubmissionRow>(
    `SELECT id, type, payload, status FROM submissions WHERE id = $1`,
    [body.id],
  );
  const submission = existing.rows[0];
  if (!submission) {
    return Response.json({ error: "Submission not found." }, { status: 404 });
  }

  if (body.action === "reject") {
    await query(
      `UPDATE submissions SET status = 'rejected', reviewed_at = NOW() WHERE id = $1`,
      [body.id],
    );
    return Response.json({ ok: true, status: "rejected" });
  }

  const entryType =
    submission.type === "lender"
      ? "lender"
      : submission.type === "rehab_cost"
        ? "rehab_cost"
        : "flip";
  const payload = submission.payload || {};
  const slugBase =
    String(payload.slug || payload.name || payload.title || `submission-${submission.id}`);
  const slug = `${slugify(slugBase)}-${submission.id}`;
  const featured = Boolean(payload.featured);

  await query(
    `INSERT INTO entries (type, slug, data, featured, published)
     VALUES ($1, $2, $3::jsonb, $4, TRUE)
     ON CONFLICT (slug) DO UPDATE SET data = EXCLUDED.data, featured = EXCLUDED.featured, updated_at = NOW()`,
    [entryType, slug, JSON.stringify(payload), featured],
  );
  await query(
    `UPDATE submissions SET status = 'approved', reviewed_at = NOW() WHERE id = $1`,
    [body.id],
  );

  return Response.json({ ok: true, status: "approved", slug });
}
