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

export function proxy(request: NextRequest): NextResponse {
  const hasSession = request.cookies.has(SESSION_COOKIE_NAME);
  if (hasSession) {
    return NextResponse.next();
  }

  const signInUrl = new URL("/signin", request.url);
  signInUrl.searchParams.set("redirect", request.nextUrl.pathname);
  return NextResponse.redirect(signInUrl);
}

export const config = {
  matcher: ["/account", "/account/:path*", "/wardrobe", "/wardrobe/:path*", "/outfits", "/outfits/:path*"],
};
