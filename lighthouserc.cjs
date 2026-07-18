// M6 spec §8 budgets, verbatim: Performance ≥90, A11y ≥95, LCP <2.5s,
// CLS <0.1, script transfer ≤200KB. Runs against a production build:
//   npm run lighthouse
// (the prelighthouse hook builds first; needs Chrome — set CHROME_PATH if
// LHCI can't find it).
//
// Authenticated pages (/wardrobe, /outfits) redirect to /signin without a
// session, so CI asserts the public pages; authenticated audits are the
// documented manual step in README.md. "PWA installable" can't be asserted
// here at all — Lighthouse 12 removed the PWA category — so the manifest
// contract is unit-tested instead (lib/manifest.test.ts).
module.exports = {
  ci: {
    collect: {
      // Port 3400, not 3000: a stray `next dev` on the default port would be
      // silently audited instead of the production build LHCI just made
      // (dev bundles are ~20MB — every number becomes garbage).
      startServerCommand: "npm run start -- -p 3400",
      startServerReadyPattern: "Ready",
      url: ["http://localhost:3400/", "http://localhost:3400/signin"],
      numberOfRuns: 1,
      settings: {
        budgets: [{ path: "/*", resourceSizes: [{ resourceType: "script", budget: 200 }] }],
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.9 }],
        "categories:accessibility": ["error", { minScore: 0.95 }],
        "largest-contentful-paint": ["error", { maxNumericValue: 2500 }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.1 }],
        "resource-summary:script:size": ["error", { maxNumericValue: 204800 }],
      },
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci" },
  },
};
