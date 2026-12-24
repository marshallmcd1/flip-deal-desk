import { hasDatabase, logError, query } from "@/lib/db";
import { validateSignupEmail } from "@/lib/email-validate";
import { sendOwnerEmail } from "@/lib/resend";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      company?: string;
      package?: string;
      message?: string;
    };
    const emailError = validateSignupEmail(body.email || "");
    if (emailError) {
      return Response.json({ error: emailError }, { status: 400 });
    }
    if (!body.message?.trim()) {
      return Response.json({ error: "Add a short message." }, { status: 400 });
    }
    if (!hasDatabase()) {
      return Response.json(
        { error: "Inquiries are unavailable until the database is configured." },
        { status: 503 },
      );
    }

    const inserted = await query<{ id: number }>(
      `INSERT INTO sponsor_inquiries (name, email, company, package, message)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [
        (body.name || "").slice(0, 120),
        (body.email || "").trim().toLowerCase(),
        (body.company || "").slice(0, 160),
        (body.package || "").slice(0, 80),
        body.message.trim().slice(0, 4000),
      ],
    );
    const id = inserted.rows[0]?.id;
    await sendOwnerEmail(
      `Sponsor inquiry from ${body.company || body.name || body.email}`,
      `<p><strong>${escapeHtml(body.name || "")}</strong> (${escapeHtml(body.email || "")})</p>
       <p>Company: ${escapeHtml(body.company || "—")}</p>
       <p>Package: ${escapeHtml(body.package || "—")}</p>
       <p>${escapeHtml(body.message || "")}</p>`,
      `sponsor-inquiry/${id}`,
    );
    return Response.json({ ok: true });
  } catch (error) {
    const err = error as Error;
    await logError(err.message, "/api/sponsor-inquiry", err.stack);
    return Response.json({ error: "Could not send that inquiry." }, { status: 500 });
  }
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
