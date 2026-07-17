import * as Sentry from "@sentry/nextjs";

// Errors-only (M6 spec §7): no tracing, no replay — protects the 200KB script
// budget. Silent noop until the owner supplies NEXT_PUBLIC_SENTRY_DSN (see
// HANDOFF.md blockers).
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
if (dsn) {
  Sentry.init({ dsn, environment: process.env.NODE_ENV, sendDefaultPii: false });
}

// Next calls this on soft navigations; Sentry ignores it while uninitialized.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
