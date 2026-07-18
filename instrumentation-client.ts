// Errors-only Sentry (M6 spec §7), env-gated AND lazy: a static
// `import * as Sentry from "@sentry/nextjs"` would put the whole SDK
// (~140KB transfer) in every page's critical path — a third of the 200KB
// script budget — even while no DSN exists anywhere. With no DSN this file
// contributes nothing; with one, the SDK loads as an async chunk after
// hydration (very-early errors before it lands are the accepted trade).
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

const sdk = dsn
  ? import("@sentry/nextjs").then((Sentry) => {
      Sentry.init({ dsn, environment: process.env.NODE_ENV, sendDefaultPii: false });
      return Sentry;
    })
  : null;

// Next calls this on soft navigations; forwarded once the SDK is up.
export const onRouterTransitionStart = (href: string, navigationType: string): void => {
  void sdk?.then((Sentry) => Sentry.captureRouterTransitionStart(href, navigationType));
};
