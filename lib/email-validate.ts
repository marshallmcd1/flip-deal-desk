const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const BLOCKED_LOCAL = [
  "test",
  "testing",
  "asdf",
  "qwerty",
  "fake",
  "spam",
  "junk",
  "noreply",
  "no-reply",
  "nobody",
  "null",
  "undefined",
];

const BLOCKED_DOMAINS = [
  "example.com",
  "example.org",
  "example.net",
  "mailinator.com",
  "guerrillamail.com",
  "guerrillamail.net",
  "10minutemail.com",
  "tempmail.com",
  "temp-mail.org",
  "throwaway.email",
  "yopmail.com",
  "trashmail.com",
  "sharklasers.com",
  "getnada.com",
  "maildrop.cc",
  "discard.email",
  "fakeinbox.com",
  "mailnesia.com",
  "mintemail.com",
  "mytemp.email",
  "tempail.com",
  "dispostable.com",
  "mailcatch.com",
  "trash-mail.com",
];

const BLOCKED_DOMAIN_SNIPPETS = [
  "mailinator",
  "tempmail",
  "temp-mail",
  "throwaway",
  "guerrilla",
  "10minute",
  "yopmail",
  "trashmail",
  "fakeinbox",
  "discard.email",
];

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function validateSignupEmail(email: string): string | null {
  const value = normalizeEmail(email);
  if (!value) return "Enter an email address.";
  if (!EMAIL_RE.test(value)) return "Enter a valid email address.";

  const [local, domain] = value.split("@");
  if (!local || !domain) return "Enter a valid email address.";
  if (local.length < 2) return "That email looks incomplete.";
  if (BLOCKED_LOCAL.includes(local) || local.startsWith("test")) {
    return "Please use a real email address.";
  }
  if (BLOCKED_DOMAINS.includes(domain)) {
    return "Please use a real email address.";
  }
  if (BLOCKED_DOMAIN_SNIPPETS.some((snippet) => domain.includes(snippet))) {
    return "Please use a real email address.";
  }
  return null;
}
