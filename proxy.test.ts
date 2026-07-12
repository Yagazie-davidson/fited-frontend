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

  test("matcher only covers /account and its subpaths", () => {
    expect(config.matcher).toEqual(["/account", "/account/:path*"]);
  });
});
