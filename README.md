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
  `@testing-library/react` next to each client component). No Playwright/E2E
  yet — see `docs/ENGINEERING_SPEC.md`'s M1 task-11 implementation note.

## Status: M2 Phase 2 complete (wardrobe UI)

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
