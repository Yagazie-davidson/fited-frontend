# fited-web

Next.js (App Router) frontend for the Digital Wardrobe (fited).

## Local development

```bash
cp .env.local.example .env.local   # points API_URL at fited-api
npm install
npm run dev                        # http://localhost:3000
```

Requires `fited-api` running locally (see its README) — the landing page
calls `/api/healthz`, which `next.config.ts` rewrites to `fited-api`.

## Scripts

- `npm run dev` / `npm run build` — **must** use webpack (`--webpack` flag,
  already wired into these scripts), not Turbopack. `@serwist/next` (PWA
  service worker) only has a webpack build integration as of Next 16;
  Turbopack support is experimental upstream. See HANDOFF.md.
- `npm run typecheck` — checks the app (`tsconfig.json`) and the service
  worker (`tsconfig.worker.json`) separately, since `app/sw.ts` needs the
  `webworker` lib, which conflicts with the app's `dom` lib.
- `npm run lint`
- `npm test` — Vitest (unit tests in `lib/`, component tests via
  `@testing-library/react` next to each client component, plus `vitest-axe`
  a11y smoke cases). No Playwright/E2E — see `docs/ENGINEERING_SPEC.md`'s M1
  task-11 implementation note.
- `npm run lighthouse` — builds production (SW-less, `LHCI_DISABLE_SW=1` —
  precache warming isn't page script; deviation 96) and audits `/` +
  `/signin` on port 3400 (a stray dev server on 3000 would be audited
  instead) against the M6 budgets (`lighthouserc.cjs`: Performance ≥90,
  A11y ≥95, LCP <2.5s, CLS <0.1, script ≤200KB, emulated mobile). Needs
  Chrome — set `CHROME_PATH` if LHCI can't find it. CI runs the same job.
  Rebuild normally afterwards if you want the SW back in `.next`.
- `node scripts/generate-icons.mjs` — regenerates `public/icons/` from the
  inline SVG mark after a glyph tweak.

## PWA (M6)

- **Install:** the manifest (`public/manifest.webmanifest`) opens installed
  apps at `/wardrobe`. Chromium: Settings → `INSTALL APP` re-triggers the
  captured native prompt. iOS Safari: Share → Add to Home Screen (the
  Settings row shows this hint). Lighthouse 12 removed the PWA category, so
  installability is enforced by `lib/manifest.test.ts` + a manual install
  check per release.
- **Offline (read-only):** the service worker (`app/sw.ts`) precaches the
  app shell + `/~offline`, caches Cloudinary images (cache-first, 200-entry
  LRU) and page shells (network-first, 3s timeout); wardrobe/outfit JSON
  survives restarts via TanStack Query persistence to IndexedDB
  (`lib/query-persister.ts`, busted per build). Mutations offline fail with
  a "You're offline" message. Signing out (or deleting the account) purges
  every local trace — query cache, IndexedDB payload, builder draft, SW
  runtime caches (`lib/purge-local-data.ts`).
- **Updates:** new deploys don't activate silently (`skipWaiting: false`);
  a `NEW VERSION AVAILABLE — RELOAD` toast promotes the waiting worker.
- **Version:** stamped from git at build (`next.config.ts` →
  `lib/app-version.ts`); shown in Settings, used as the persistence buster
  and the `/~offline` precache revision.

### Authenticated-page Lighthouse audits (manual)

CI audits only public pages (`/wardrobe` redirects to `/signin` without a
session). To audit signed-in surfaces: sign in via magic link in Chrome,
copy the `dw_session` cookie value from DevTools, then

```bash
npx lhci collect --url=http://localhost:3000/wardrobe \
  --settings.extraHeaders='{"Cookie":"dw_session=<value>"}'
```

## Observability (M6)

Errors-only Sentry, env-gated **and lazy** — with no
`NEXT_PUBLIC_SENTRY_DSN` set, zero Sentry bytes ship to the client; with
one, the SDK loads as an async chunk after hydration (deviation 97). Error
boundaries (`app/error.tsx`, `app/global-error.tsx`) report through
`lib/report-error.ts`. Source-map upload additionally needs
`SENTRY_AUTH_TOKEN`/`SENTRY_ORG`/`SENTRY_PROJECT`, wired conditionally in
`next.config.ts`. See `.env.local.example`.

## Status: M6 complete (PWA polish, performance & launch hardening)

**M6:** installable PWA (manifest + icons + install row), read-only offline
browsing, update toast, bottom tab bar (`WARDROBE / OUTFITS / SETTINGS`),
`/account` rebuilt as the Settings screen (display-name edit via
`PATCH /v1/me`, sign-in methods, version), 404/500/global/offline error
pages, env-gated Sentry, LHCI budgets, `vitest-axe` a11y net. M3 (browse/
search/filter), M4 (outfit builder), and M5 (recommendations) shipped
earlier — see `HANDOFF.md`.

## Milestone history: M2 Phase 2 (wardrobe UI)

**M1 (auth):** `/signin` (magic link + Google), `/auth/verify` (magic-link
landing), `/account` (signed-in shell), `proxy.ts` (route guard).

**M2 Phase 2 (wardrobe):** `/wardrobe` — responsive grid grouped by category,
add-item flow (camera/picker → local preview → optimistic card → cutout swaps
in via 2s polling), draggable item-detail sheet (Framer Motion) with edit /
soft-delete-with-undo / reprocess. Built on TanStack Query (`app/providers.tsx`)
and a typed client (`lib/wardrobe-api.ts`) against `fited-api`'s M2 endpoints.
Wardrobe images are delivered straight from Cloudinary via a custom
`next/image` loader — set `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` (see
`.env.local.example`).

**`NEXT_PUBLIC_CUTOUTS_ENABLED`** mirrors `fited-api`'s `BG_REMOVAL_ENABLED`
(the web cannot read API env — the two must be flipped together at deploy
time). When `"true"`, the wardrobe shows a dismissible banner offering to
reprocess `READY` items that have no cutout (uploaded while the API flag was
off). It's inlined at build time, so changing it requires a rebuild. Posture:
`true` in dev and prod since the API's Cloudinary entitlement smoke test
passed on 2026-07-16 (see `fited-api/README.md`).

See `docs/M2_PLAN.md` §5 (in the sibling `fited` docs folder) and `HANDOFF.md`
for the full plan and deviations.
