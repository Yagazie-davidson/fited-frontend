import { describe, expect, test } from "vitest";
import { sanitizeRedirectPath } from "./redirect-path";

describe("sanitizeRedirectPath", () => {
  test("passes through a plain relative path", () => {
    expect(sanitizeRedirectPath("/account")).toBe("/account");
    expect(sanitizeRedirectPath("/account/danger-zone")).toBe("/account/danger-zone");
  });

  test("defaults to /account when absent", () => {
    expect(sanitizeRedirectPath(undefined)).toBe("/account");
  });

  test("rejects protocol-relative URLs (open-redirect via //evil.com)", () => {
    expect(sanitizeRedirectPath("//evil.com")).toBe("/account");
  });

  test("rejects absolute URLs to another host", () => {
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/account");
    expect(sanitizeRedirectPath("http://evil.com/account")).toBe("/account");
  });

  test("rejects a path that doesn't start with a single leading slash", () => {
    expect(sanitizeRedirectPath("account")).toBe("/account");
    expect(sanitizeRedirectPath("")).toBe("/account");
  });

  test("rejects a backslash-prefixed path some browsers treat as protocol-relative", () => {
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/account");
  });

  test("takes the first value when given an array (repeated query param)", () => {
    expect(sanitizeRedirectPath(["/account/danger-zone", "/somewhere-else"])).toBe(
      "/account/danger-zone",
    );
  });
});
