import { Resend } from "resend";

export function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

export function resendFrom() {
  return process.env.RESEND_FROM || "Start up houses <onboarding@resend.dev>";
}

export function resendSegmentId() {
  return (
    process.env.RESEND_SEGMENT_ID || "abf22871-8692-43d6-a4ac-86a6ca6e5654"
  );
}

export async function addContactToSegment(email: string) {
  const resend = getResend();
  if (!resend) return;
  const segmentId = resendSegmentId();
  const created = await resend.contacts.create({
    email,
    unsubscribed: false,
    segments: [{ id: segmentId }],
  });
  if (!created.error) return;

  const existing = await resend.contacts.get({ email });
  if (existing.error || !existing.data?.id) {
    console.error("Resend contact error:", created.error.message);
    return;
  }
  const added = await resend.contacts.segments.add({
    contactId: existing.data.id,
    segmentId,
  });
  if (added.error) {
    console.error("Resend segment error:", added.error.message);
  }
}

export async function sendOwnerEmail(subject: string, html: string, idempotencyKey: string) {
  const resend = getResend();
  const owner = process.env.OWNER_EMAIL;
  if (!resend || !owner) return;
  const { error } = await resend.emails.send(
    {
      from: resendFrom(),
      to: [owner],
      subject,
      html,
    },
    { idempotencyKey },
  );
  if (error) {
    console.error("Resend send error:", error.message);
  }
}
