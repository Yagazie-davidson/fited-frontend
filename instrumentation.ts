import * as Sentry from "@sentry/nextjs";

// Server-side Sentry (M6 spec §7): errors-only, env-gated. SENTRY_DSN keeps
// server config server-side; falls back to the public DSN so one env var can
// drive both when that's all the owner sets.
export async function register(): Promise<void> {
  const dsn = process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (dsn && process.env.NEXT_RUNTIME === "nodejs") {
    Sentry.init({ dsn, environment: process.env.NODE_ENV });
  }
}

export const onRequestError = Sentry.captureRequestError;
