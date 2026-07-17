// Build identity: stamped into the bundle at build time (next.config.ts env).
// Drives the persisted-query-cache buster, the SW precache revision for
// /~offline, and the Settings version line. "dev" outside a git checkout.
export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "dev";
