"use client";

// Client-side error reporting for the error boundaries. Same lazy/env-gated
// posture as instrumentation-client.ts: no DSN → no Sentry bytes, ever; a
// static SDK import here would drag the SDK into the eagerly-preloaded error
// boundary chunks and blow the script budget.
export function reportError(error: unknown): void {
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
  void import("@sentry/nextjs").then((Sentry) => {
    Sentry.captureException(error);
  });
}
