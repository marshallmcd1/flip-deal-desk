import { SITE_NAME, siteUrl } from "@/lib/site";

export type NewsletterPick = {
  title: string;
  href: string;
  blurb?: string;
};

export type NewsletterSponsor = {
  name: string;
  href: string;
};

export function buildWeeklyNewsletterHtml(options: {
  picks: NewsletterPick[];
  sponsor?: NewsletterSponsor | null;
  weekOf?: string;
}) {
  const base = siteUrl();
  const picks = options.picks.slice(0, 5);
  const weekOf = options.weekOf || "this Tuesday";
  const sponsor = options.sponsor;

  const pickRows = picks
    .map((pick, index) => {
      const href = pick.href.startsWith("http") ? pick.href : `${base}${pick.href}`;
      const blurb = pick.blurb
        ? `<div style="color:#5c564c;font-size:14px;line-height:1.45;margin-top:4px;">${escapeHtml(pick.blurb)}</div>`
        : "";
      return `<tr>
        <td style="padding:12px 0;border-bottom:1px solid #e7e1d6;vertical-align:top;width:28px;color:#1f4d3a;font-weight:700;">${index + 1}.</td>
        <td style="padding:12px 0;border-bottom:1px solid #e7e1d6;">
          <a href="${escapeHtml(href)}" style="color:#1c1915;font-weight:700;text-decoration:none;">${escapeHtml(pick.title)}</a>
          ${blurb}
        </td>
      </tr>`;
    })
    .join("");

  const sponsorLine = sponsor
    ? `<p style="margin:24px 0 0;color:#5c564c;font-size:13px;">Sponsored by <a href="${escapeHtml(sponsor.href.startsWith("http") ? sponsor.href : `${base}${sponsor.href}`)}" style="color:#1f4d3a;font-weight:700;">${escapeHtml(sponsor.name)}</a></p>`
    : `<p style="margin:24px 0 0;color:#5c564c;font-size:13px;">Sponsored by ${SITE_NAME} partners</p>`;

  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f6f3ee;font-family:Georgia,'Times New Roman',serif;color:#1c1915;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f3ee;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e1d6;padding:28px 24px;">
            <tr>
              <td>
                <p style="margin:0 0 6px;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#1f4d3a;font-family:Arial,sans-serif;">${SITE_NAME}</p>
                <h1 style="margin:0 0 8px;font-size:26px;line-height:1.2;">Five picks for ${escapeHtml(weekOf)}</h1>
                <p style="margin:0 0 18px;color:#5c564c;font-size:15px;line-height:1.5;font-family:Arial,sans-serif;">Sourced lenders, rehab benchmarks, and real flip math. One line each.</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${pickRows}</table>
                ${sponsorLine}
                <p style="margin:20px 0 0;font-family:Arial,sans-serif;font-size:13px;">
                  <a href="${base}" style="color:#1f4d3a;">Open the deal calculator</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
