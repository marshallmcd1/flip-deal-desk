import { hasDatabase, logError, query } from "@/lib/db";
import { validateSignupEmail } from "@/lib/email-validate";

const TYPES = new Set(["flip", "rehab_cost", "lender"]);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      type?: string;
      submitterName?: string;
      submitterEmail?: string;
      payload?: Record<string, unknown>;
    };
    if (!body.type || !TYPES.has(body.type)) {
      return Response.json({ error: "Choose a submission type." }, { status: 400 });
    }
    const emailError = validateSignupEmail(body.submitterEmail || "");
    if (emailError) {
      return Response.json({ error: emailError }, { status: 400 });
    }
    if (!body.payload || typeof body.payload !== "object") {
      return Response.json({ error: "Missing submission details." }, { status: 400 });
    }
    if (!hasDatabase()) {
      return Response.json(
        { error: "Submissions are unavailable until the database is configured." },
        { status: 503 },
      );
    }

    await query(
      `INSERT INTO submissions (type, payload, submitter_name, submitter_email)
       VALUES ($1, $2::jsonb, $3, $4)`,
      [
        body.type,
        JSON.stringify(body.payload),
        (body.submitterName || "").slice(0, 120),
        (body.submitterEmail || "").trim().toLowerCase(),
      ],
    );
    return Response.json({ ok: true });
  } catch (error) {
    const err = error as Error;
    await logError(err.message, "/api/submit", err.stack);
    return Response.json({ error: "Could not save that submission." }, { status: 500 });
  }
}
