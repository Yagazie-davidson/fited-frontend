import { afterEach, describe, expect, test, vi } from "vitest";
import {
  checkMagicLinkToken,
  consumeMagicLinkToken,
  deleteAccount,
  requestMagicLink,
  signOut,
  signOutAll,
  updateProfile,
} from "./api-client";

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("requestMagicLink", () => {
  test("POSTs to the relative /api rewrite path with the email, and succeeds on 202", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}, 202));
    vi.stubGlobal("fetch", fetchMock);

    const result = await requestMagicLink("person@example.com");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/auth/magic-link",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ "content-type": "application/json" }),
        body: JSON.stringify({ email: "person@example.com" }),
      }),
    );
    expect(result).toEqual({ ok: true, data: undefined });
  });

  test("surfaces the API's error code and message on a 400", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ error: { code: "VALIDATION", message: "A valid email is required." } }, 400),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await requestMagicLink("not-an-email");

    expect(result).toEqual({
      ok: false,
      code: "VALIDATION",
      message: "A valid email is required.",
    });
  });

  test("returns a network-error result rather than throwing when fetch rejects", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    const result = await requestMagicLink("person@example.com");

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("NETWORK_ERROR");
      expect(result.message).toBe("Could not reach the server. Check your connection.");
    }
  });

  test("network failures while the browser is offline get the offline message", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    Object.defineProperty(window.navigator, "onLine", { configurable: true, value: false });

    const result = await requestMagicLink("person@example.com");

    Object.defineProperty(window.navigator, "onLine", { configurable: true, value: true });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("NETWORK_ERROR");
      expect(result.message).toBe("You're offline. This needs a connection.");
    }
  });
});

describe("updateProfile", () => {
  test("PATCHes /api/v1/me with the display name and returns the user", async () => {
    const user = {
      id: "1",
      email: "a@b.c",
      emailVerified: true,
      displayName: "Dee",
      avatarUrl: null,
      authMethods: ["EMAIL"],
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ user }, 200));
    vi.stubGlobal("fetch", fetchMock);

    const result = await updateProfile("Dee");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/me",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ displayName: "Dee" }),
      }),
    );
    expect(result).toEqual({ ok: true, data: { user } });
  });

  test("sends null to clear the display name", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ user: {} }, 200));
    vi.stubGlobal("fetch", fetchMock);

    await updateProfile(null);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/me",
      expect.objectContaining({ body: JSON.stringify({ displayName: null }) }),
    );
  });
});

describe("checkMagicLinkToken", () => {
  test("GETs the verify endpoint with the token as a query param", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ status: "valid" }, 200));
    vi.stubGlobal("fetch", fetchMock);

    const result = await checkMagicLinkToken("the-token");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/auth/magic-link/verify?token=the-token",
      expect.objectContaining({ method: "GET" }),
    );
    expect(result).toEqual({ ok: true, data: { status: "valid" } });
  });

  test("URL-encodes the token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ status: "invalid" }, 200));
    vi.stubGlobal("fetch", fetchMock);

    await checkMagicLinkToken("a token/with?special&chars");

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/v1/auth/magic-link/verify?token=${encodeURIComponent("a token/with?special&chars")}`,
      expect.anything(),
    );
  });
});

describe("consumeMagicLinkToken", () => {
  test("POSTs the token and returns the signed-in user", async () => {
    const user = {
      id: "1",
      email: "person@example.com",
      emailVerified: true,
      displayName: null,
      avatarUrl: null,
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ user }, 200));
    vi.stubGlobal("fetch", fetchMock);

    const result = await consumeMagicLinkToken("the-token");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/auth/magic-link/verify",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ token: "the-token" }),
      }),
    );
    expect(result).toEqual({ ok: true, data: { user } });
  });

  test("surfaces MAGIC_LINK_EXPIRED on a 400", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        { error: { code: "MAGIC_LINK_EXPIRED", message: "This link has expired. Request a new one." } },
        400,
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await consumeMagicLinkToken("the-token");

    expect(result).toEqual({
      ok: false,
      code: "MAGIC_LINK_EXPIRED",
      message: "This link has expired. Request a new one.",
    });
  });
});

describe("signOut / signOutAll / deleteAccount", () => {
  test("signOut POSTs to /api/v1/auth/signout", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}, 200));
    vi.stubGlobal("fetch", fetchMock);

    const result = await signOut();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/auth/signout",
      expect.objectContaining({ method: "POST" }),
    );
    expect(result).toEqual({ ok: true, data: undefined });
  });

  test("signOutAll POSTs to /api/v1/auth/signout-all", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}, 200));
    vi.stubGlobal("fetch", fetchMock);

    await signOutAll();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/auth/signout-all",
      expect.objectContaining({ method: "POST" }),
    );
  });

  test("deleteAccount DELETEs /api/v1/me", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}, 202));
    vi.stubGlobal("fetch", fetchMock);

    const result = await deleteAccount();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/me",
      expect.objectContaining({ method: "DELETE" }),
    );
    expect(result).toEqual({ ok: true, data: undefined });
  });

  test("401 with no session surfaces UNAUTHENTICATED rather than throwing", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, 401),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await signOut();

    expect(result).toEqual({ ok: false, code: "UNAUTHENTICATED", message: "Sign in required." });
  });
});
