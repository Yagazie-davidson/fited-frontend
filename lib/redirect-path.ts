const DEFAULT_REDIRECT = "/account";

// spec §6.6 threat checklist: "open-redirect-proof (redirect params
// validated against an allowlist path prefix)". Only a same-origin path
// starting with exactly one `/` is accepted — `//host`, `\\host`, and
// absolute URLs are all ways browsers can be tricked into treating a value
// as protocol-relative, so all of them fall back to the default.
export function sanitizeRedirectPath(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return DEFAULT_REDIRECT;
  if (!/^\/[^/\\]/.test(value)) return DEFAULT_REDIRECT;
  return value;
}
