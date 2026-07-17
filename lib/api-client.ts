import type { ApiSessionUser } from "./session";

// Browser-side calls only. Every path here is relative, going through
// Next's `/api/*` rewrite (next.config.ts) so response cookies land as
// first-party on the web app's own origin — spec D2. Server Components
// needing the session should use lib/session.ts instead, which calls the
// API directly.
export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string };

interface ErrorEnvelope {
  error: { code: string; message: string };
}

// Exported so lib/wardrobe-api.ts reuses this exact fetch wrapper (relative
// `/api/*` path, error-envelope unwrapping, network-error result) rather than
// inventing a second, subtly-different one.
export async function apiRequest<T>(
  path: string,
  init?: { method?: string; body?: unknown },
): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: init?.method ?? "GET",
      ...(init?.body !== undefined
        ? { headers: { "content-type": "application/json" }, body: JSON.stringify(init.body) }
        : {}),
    });
  } catch {
    // Same code either way (no caller branches on it) — only the message
    // distinguishes "the API is down" from "you have no connection" (M6).
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message: offline
        ? "You're offline. This needs a connection."
        : "Could not reach the server. Check your connection.",
    };
  }

  // Every current auth endpoint responds with a JSON body, including empty
  // success bodies (`{}`) — safe to always attempt to parse.
  const body = await res.json().catch(() => null);

  if (!res.ok) {
    const envelope = body as ErrorEnvelope | null;
    return {
      ok: false,
      code: envelope?.error?.code ?? "UNKNOWN_ERROR",
      message: envelope?.error?.message ?? "Something went wrong. Try again.",
    };
  }

  return { ok: true, data: body as T };
}

// These four endpoints respond with an empty `{}` success body — discard it
// so callers get a genuine `undefined` rather than an empty-but-truthy object.
export async function apiRequestVoid(
  path: string,
  init: { method: string; body?: unknown },
): Promise<ApiResult<undefined>> {
  const result = await apiRequest<unknown>(path, init);
  return result.ok ? { ok: true, data: undefined } : result;
}

export function requestMagicLink(email: string): Promise<ApiResult<undefined>> {
  return apiRequestVoid("/api/v1/auth/magic-link", { method: "POST", body: { email } });
}

export type MagicLinkTokenStatus = "valid" | "expired" | "invalid";

export function checkMagicLinkToken(
  token: string,
): Promise<ApiResult<{ status: MagicLinkTokenStatus }>> {
  return apiRequest(`/api/v1/auth/magic-link/verify?token=${encodeURIComponent(token)}`);
}

export function consumeMagicLinkToken(
  token: string,
): Promise<ApiResult<{ user: ApiSessionUser }>> {
  return apiRequest("/api/v1/auth/magic-link/verify", { method: "POST", body: { token } });
}

export function signOut(): Promise<ApiResult<undefined>> {
  return apiRequestVoid("/api/v1/auth/signout", { method: "POST" });
}

export function signOutAll(): Promise<ApiResult<undefined>> {
  return apiRequestVoid("/api/v1/auth/signout-all", { method: "POST" });
}

export function deleteAccount(): Promise<ApiResult<undefined>> {
  return apiRequestVoid("/api/v1/me", { method: "DELETE" });
}

// M6 settings: displayName 1–80 chars server-side; null clears it. Response
// mirrors GET /v1/me (including authMethods).
export function updateProfile(displayName: string | null): Promise<ApiResult<{ user: ApiSessionUser }>> {
  return apiRequest("/api/v1/me", { method: "PATCH", body: { displayName } });
}
