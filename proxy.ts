import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Next.js 16 renamed `middleware.ts` to `proxy.ts` (same mechanism). Per its
// own guidance, Proxy should only do optimistic, cookie-presence checks —
// not full session validation/slow data fetching — so this only asks "is
// there a session cookie at all," never "is it still valid." The real check
// (GET /v1/me) happens server-side in the /account page itself via
// lib/session.ts; a stale/expired/revoked cookie that slips past this
// optimistic guard gets redirected there instead.
const SESSION_COOKIE_NAME = "dw_session"; // must match fited-api's middleware/auth.ts

/**
 * The `/api/*` → API hop, which `next.config.ts`'s rewrite would otherwise
 * handle on its own.
 *
 * It lives here because the dev-time API is reached through an ngrok tunnel
 * (docs/DEVICE_TESTING.md), and ngrok's free tier answers anything that looks
 * like a browser navigation with an interstitial HTML page instead of proxying
 * it. That is not a cosmetic problem: Google OAuth's start and callback are
 * both top-level navigations carrying `Accept: text/html`, so both would
 * receive the interstitial rather than the API's 302 — sign-in breaks
 * completely, while `fetch`-based JSON calls keep working, which makes it look
 * like an auth bug rather than a tunnel one.
 *
 * The documented bypass is a request header, and it has to be set by the
 * client: ngrok evaluates the interstitial at its edge *before* agent-side
 * traffic policy runs, so `--traffic-policy-file` cannot inject it (verified).
 * `next.config.ts` rewrites cannot add request headers either. Proxy is the
 * only hop that can, hence this exception to the "keep Proxy lightweight" rule
 * above.
 *
 * Harmless on any origin that is not ngrok — it is one ignored request header.
 * When the API eventually moves to a real host, delete this branch and let the
 * `next.config.ts` rewrite take the path back.
 */
function proxyToApi(request: NextRequest): NextResponse {
  // Read per call, not at module scope, so tests can stub it — same pattern as
  // lib/session.ts.
  const apiUrl = process.env.API_URL ?? "http://localhost:4000";
  const { pathname, search } = request.nextUrl;

  const headers = new Headers(request.headers);
  headers.set("ngrok-skip-browser-warning", "true");

  // Strip the `/api` prefix the rewrite in next.config.ts also strips: the API
  // serves `/v1/...` and `/healthz`, not `/api/v1/...`.
  const destination = new URL(`${pathname.slice("/api".length)}${search}`, apiUrl);

  return NextResponse.rewrite(destination, { request: { headers } });
}

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;

  // Must come before the session check: the API authenticates its own requests
  // and answers 401 in JSON. Redirecting an unauthenticated API call to the
  // HTML sign-in page would hand `fetch` a 307 to a document it cannot parse.
  if (pathname.startsWith("/api/")) {
    return proxyToApi(request);
  }

  const hasSession = request.cookies.has(SESSION_COOKIE_NAME);
  if (hasSession) {
    return NextResponse.next();
  }

  const signInUrl = new URL("/signin", request.url);
  signInUrl.searchParams.set("redirect", pathname);
  return NextResponse.redirect(signInUrl);
}

export const config = {
  matcher: [
    "/api/:path*",
    "/account",
    "/account/:path*",
    "/wardrobe",
    "/wardrobe/:path*",
    "/outfits",
    "/outfits/:path*",
  ],
};
