// Server-only: fetches the caller's session directly from fited-api, not
// through the `/api/*` Next rewrite. Server Components already run on the
// server, so there is no first-party-cookie reason to go through the
// rewrite here (that rewrite exists for *browser*-originated requests,
// spec D2) — this calls API_URL directly and forwards whatever cookie
// header the caller read from `next/headers` `cookies()`.
export interface ApiSessionUser {
  id: string;
  email: string;
  emailVerified: boolean;
  displayName: string | null;
  avatarUrl: string | null;
  // M6: sign-in methods for the Settings screen ("EMAIL" always, "GOOGLE"
  // when linked). Optional — older fixtures and the OAuth callback payload
  // may omit it.
  authMethods?: string[];
}

// `proxy.ts` (task 11's route guard) only checks cookie *presence* — Next's
// own guidance is that Proxy shouldn't do full session validation/slow data
// fetching. This function is the real check: it calls `GET /v1/me`, so a
// stale/expired/revoked cookie is correctly treated as signed-out even
// though Proxy let the request through.
export async function getSessionUser(
  cookieHeader: string | null | undefined,
): Promise<ApiSessionUser | null> {
  if (!cookieHeader) return null;

  const apiUrl = process.env.API_URL ?? "http://localhost:4000";

  try {
    const res = await fetch(`${apiUrl}/v1/me`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    });
    if (!res.ok) return null;

    const body = (await res.json()) as { user: ApiSessionUser };
    return body.user;
  } catch {
    // API unreachable — render as signed-out rather than crashing the page.
    // Mirrors app/page.tsx's existing M0 health-check error handling.
    return null;
  }
}
