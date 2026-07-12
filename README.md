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

## Status: M0 (foundation)

Landing page shows live API status only. No auth, no wardrobe UI yet — see
`docs/ENGINEERING_SPEC.md` (in the sibling `fited` docs folder) for the
milestone plan. Do not add M1+ features here until M0 is reviewed and
accepted.
