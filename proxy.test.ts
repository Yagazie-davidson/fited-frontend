import { describe, expect, test } from "vitest";
import { NextRequest } from "next/server";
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

  test("matcher covers /account, /wardrobe, and /outfits with their subpaths", () => {
    expect(config.matcher).toEqual([
      "/account",
      "/account/:path*",
      "/wardrobe",
      "/wardrobe/:path*",
      "/outfits",
      "/outfits/:path*",
    ]);
  });
});
