import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { proxy, config } from "./proxy";

function requestFor(path: string, cookie?: string): NextRequest {
  const headers = cookie ? { cookie } : undefined;
  return new NextRequest(new URL(path, "http://localhost:3000"), { headers });
}

describe("proxy", () => {
  test("redirects to /signin when /account is visited with no session cookie", () => {
    const res = proxy(requestFor("/account"));

    expect(res?.status).toBe(307);
    const location = new URL(res!.headers.get("location")!);
    expect(location.pathname).toBe("/signin");
    expect(location.searchParams.get("redirect")).toBe("/account");
  });

  test("preserves a nested /account path in the redirect param", () => {
    const res = proxy(requestFor("/account/danger-zone"));

    const location = new URL(res!.headers.get("location")!);
    expect(location.searchParams.get("redirect")).toBe("/account/danger-zone");
  });

  test("does not redirect when the dw_session cookie is present", () => {
    const res = proxy(requestFor("/account", "dw_session=some-raw-token"));

    // NextResponse.next() carries no redirect Location header.
    expect(res?.headers.get("location")).toBeNull();
  });

  test("redirects to /signin when /wardrobe is visited with no session cookie", () => {
    const res = proxy(requestFor("/wardrobe"));

    const location = new URL(res!.headers.get("location")!);
    expect(location.pathname).toBe("/signin");
    expect(location.searchParams.get("redirect")).toBe("/wardrobe");
  });

  test("redirects to /signin when /outfits is visited with no session cookie", () => {
    const res = proxy(requestFor("/outfits"));

    const location = new URL(res!.headers.get("location")!);
    expect(location.pathname).toBe("/signin");
    expect(location.searchParams.get("redirect")).toBe("/outfits");
  });

  test("redirects to /signin when /outfits/builder is visited with no session cookie", () => {
    const res = proxy(requestFor("/outfits/builder"));

    const location = new URL(res!.headers.get("location")!);
    expect(location.pathname).toBe("/signin");
    expect(location.searchParams.get("redirect")).toBe("/outfits/builder");
  });

  test("does not redirect when /outfits is visited with the dw_session cookie present", () => {
    const res = proxy(requestFor("/outfits", "dw_session=some-raw-token"));

    expect(res?.headers.get("location")).toBeNull();
  });

  test("matcher covers /api plus /account, /wardrobe, and /outfits with their subpaths", () => {
    expect(config.matcher).toEqual([
      "/api/:path*",
      "/account",
      "/account/:path*",
      "/wardrobe",
      "/wardrobe/:path*",
      "/outfits",
      "/outfits/:path*",
    ]);
  });
});

// The rewrite destination and the added request header both travel on internal
// `x-middleware-*` headers, which is the only way to observe a rewrite without
// running a real Next server.
function rewriteTarget(res: NextResponse): string {
  return res.headers.get("x-middleware-rewrite")!;
}

describe("proxy: /api/* → API", () => {
  beforeEach(() => {
    vi.stubEnv("API_URL", "https://example.ngrok-free.dev");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("rewrites to API_URL with the /api prefix stripped", () => {
    const res = proxy(requestFor("/api/v1/me"));

    expect(rewriteTarget(res)).toBe("https://example.ngrok-free.dev/v1/me");
  });

  test("preserves the query string", () => {
    const res = proxy(requestFor("/api/v1/items?cursor=abc&limit=20"));

    expect(rewriteTarget(res)).toBe("https://example.ngrok-free.dev/v1/items?cursor=abc&limit=20");
  });

  test("sets ngrok-skip-browser-warning so the free-tier interstitial is bypassed", () => {
    const res = proxy(requestFor("/api/v1/auth/google"));

    expect(res.headers.get("x-middleware-override-headers")).toContain("ngrok-skip-browser-warning");
  });

  test("falls back to localhost when API_URL is unset", () => {
    // Must be genuinely absent, not empty: the `??` fallback is nullish-only,
    // so an empty API_URL would reach `new URL(path, "")` and throw.
    vi.stubEnv("API_URL", undefined);

    const res = proxy(requestFor("/api/healthz"));

    expect(rewriteTarget(res)).toBe("http://localhost:4000/healthz");
  });

  test("does not redirect unauthenticated API calls to /signin", () => {
    // An API call has no session cookie of its own to present; answering it
    // with a 307 to an HTML page would break every fetch in the app.
    const res = proxy(requestFor("/api/v1/me"));

    expect(res.headers.get("location")).toBeNull();
    expect(rewriteTarget(res)).toContain("/v1/me");
  });
});
