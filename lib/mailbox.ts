// spec §M1 UI requirement: "check your email" state names the email
// provider's inbox URL when derivable (gmail.com -> mail.google.com).
// Only the handful of consumer providers common enough to guess reliably —
// anything else (custom domains, Workspace/M365 tenants) returns null and
// the UI just says "check your email" without a deep link.
const PROVIDER_INBOX_URLS: Record<string, string> = {
  "gmail.com": "https://mail.google.com/mail/u/0/#inbox",
  "googlemail.com": "https://mail.google.com/mail/u/0/#inbox",
  "outlook.com": "https://outlook.live.com/mail/0/inbox",
  "hotmail.com": "https://outlook.live.com/mail/0/inbox",
  "live.com": "https://outlook.live.com/mail/0/inbox",
  "msn.com": "https://outlook.live.com/mail/0/inbox",
  "icloud.com": "https://www.icloud.com/mail",
  "me.com": "https://www.icloud.com/mail",
  "mac.com": "https://www.icloud.com/mail",
  "yahoo.com": "https://mail.yahoo.com/",
  "ymail.com": "https://mail.yahoo.com/",
  "proton.me": "https://mail.proton.me/u/0/inbox",
  "protonmail.com": "https://mail.proton.me/u/0/inbox",
};

export function deriveMailboxUrl(email: string): string | null {
  const atIndex = email.lastIndexOf("@");
  if (atIndex === -1 || atIndex === email.length - 1) return null;

  const domain = email.slice(atIndex + 1).trim().toLowerCase();
  return PROVIDER_INBOX_URLS[domain] ?? null;
}
