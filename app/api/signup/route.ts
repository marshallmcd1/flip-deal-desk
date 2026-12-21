import { hasDatabase, logError, query } from "@/lib/db";
import { normalizeEmail, validateSignupEmail } from "@/lib/email-validate";
import { addContactToSegment } from "@/lib/resend";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; source?: string };
    const email = normalizeEmail(body.email || "");
    const error = validateSignupEmail(email);
    if (error) {
      return Response.json({ error }, { status: 400 });
    }
    if (!hasDatabase()) {
      return Response.json(
        { error: "Signup is unavailable until the database is configured." },
        { status: 503 },
      );
    }

    await query(
      `INSERT INTO signups (email, source) VALUES ($1, $2)
       ON CONFLICT (email) DO NOTHING`,
      [email, (body.source || "site").slice(0, 80)],
    );
    await addContactToSegment(email);
    return Response.json({ ok: true });
  } catch (error) {
    const err = error as Error;
    await logError(err.message, "/api/signup", err.stack);
    return Response.json({ error: "Could not save that email." }, { status: 500 });
  }
}
