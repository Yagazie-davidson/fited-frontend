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

## Status: M1 in progress (auth UI)

`/signin` (magic link + Google), `/auth/verify` (magic-link landing),
`/account` (signed-in shell: sign out, sign out everywhere, delete account),
and `proxy.ts` (route guard for `/account`) are built against `fited-api`'s
M1 endpoints. No wardrobe UI yet — see `docs/ENGINEERING_SPEC.md` (in the
sibling `fited` docs folder) for the milestone plan.
