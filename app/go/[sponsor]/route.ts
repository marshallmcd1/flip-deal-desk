import { NextResponse } from "next/server";
import { hasDatabase, logError, query } from "@/lib/db";
import { getSponsorBySlug } from "@/lib/sponsors";
import { siteUrl } from "@/lib/site";

export async function GET(
  request: Request,
  context: { params: Promise<{ sponsor: string }> },
) {
  const { sponsor } = await context.params;
  const record = await getSponsorBySlug(sponsor);

  if (!record) {
    return NextResponse.redirect(new URL("/sponsor", siteUrl()));
  }

  if (hasDatabase()) {
    try {
      await query(
        `INSERT INTO sponsor_clicks (sponsor_slug, referrer, user_agent)
         VALUES ($1, $2, $3)`,
        [
          record.slug,
          request.headers.get("referer"),
          request.headers.get("user-agent"),
        ],
      );
    } catch (error) {
      const err = error as Error;
      await logError(err.message, `/go/${sponsor}`, err.stack);
    }
  }

  const target = record.targetUrl.startsWith("http")
    ? record.targetUrl
    : new URL(record.targetUrl, siteUrl()).toString();

  return NextResponse.redirect(target, 302);
}
