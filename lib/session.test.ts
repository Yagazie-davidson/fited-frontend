import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { getSessionUser } from "./session";

const user = {
  id: "11111111-1111-1111-1111-111111111111",
  email: "person@example.com",
  emailVerified: true,
  displayName: "Person",
  avatarUrl: null,
};

describe("getSessionUser", () => {
  beforeEach(() => {
    vi.stubEnv("API_URL", "http://localhost:4000");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  test("returns null without calling fetch when there is no cookie header", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await getSessionUser(undefined);

    expect(result).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("returns null for an empty cookie header", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    expect(await getSessionUser(null)).toBeNull();
    expect(await getSessionUser("")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("calls the API directly (not the /api/* rewrite) forwarding the cookie header", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ user }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await getSessionUser("dw_session=raw-token-value");

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:4000/v1/me",
      expect.objectContaining({
        headers: expect.objectContaining({ cookie: "dw_session=raw-token-value" }),
        cache: "no-store",
      }),
    );
  });

  test("returns the user on a 200 response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ user }), { status: 200 })),
    );

    const result = await getSessionUser("dw_session=raw-token-value");

    expect(result).toEqual(user);
  });

  test("returns null on a 401 response (stale or revoked session)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: "UNAUTHENTICATED", message: "no" } }), {
          status: 401,
        }),
      ),
    );

    const result = await getSessionUser("dw_session=stale-token");

    expect(result).toBeNull();
  });

  test("returns null (rather than throwing) when the API is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("fetch failed")));

    const result = await getSessionUser("dw_session=raw-token-value");

    expect(result).toBeNull();
  });
});
