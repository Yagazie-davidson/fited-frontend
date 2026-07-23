import { afterEach, describe, expect, test, vi } from "vitest";
import { checkPushSubscribed, isPushSupported, subscribeToPush } from "./push";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

const originalNotification = globalThis.Notification;

afterEach(() => {
  vi.unstubAllGlobals();
  globalThis.Notification = originalNotification;
});

describe("subscribeToPush", () => {
  test("returns unsupported when PushManager is absent", async () => {
    vi.stubGlobal("navigator", { serviceWorker: {} });
    vi.stubGlobal("window", {}); // no PushManager
    const result = await subscribeToPush();
    expect(result).toEqual({ ok: false, reason: "unsupported", message: expect.any(String) });
  });

  test("returns denied when permission is not granted", async () => {
    vi.stubGlobal("navigator", { serviceWorker: { ready: Promise.resolve({}) } });
    vi.stubGlobal("window", { PushManager: class {} });
    vi.stubGlobal("Notification", { requestPermission: vi.fn().mockResolvedValue("denied") });
    const result = await subscribeToPush();
    expect(result).toEqual({ ok: false, reason: "denied", message: expect.any(String) });
  });

  test("subscribes and POSTs the subscription on success", async () => {
    const toJSON = () => ({ endpoint: "https://push.example.com/xyz", keys: { p256dh: "P", auth: "A" } });
    const subscribe = vi.fn().mockResolvedValue({ toJSON });
    vi.stubGlobal("navigator", {
      serviceWorker: { ready: Promise.resolve({ pushManager: { subscribe } }) },
    });
    vi.stubGlobal("window", { PushManager: class {} });
    vi.stubGlobal("Notification", { requestPermission: vi.fn().mockResolvedValue("granted") });

    const fetchMock = vi
      .fn()
      // GET vapid-public-key
      .mockResolvedValueOnce(jsonResponse({ publicKey: "BExample-Key_123" }))
      // POST subscriptions
      .mockResolvedValueOnce(jsonResponse({}, 201));
    vi.stubGlobal("fetch", fetchMock);

    const result = await subscribeToPush();
    expect(result).toEqual({ ok: true });

    // applicationServerKey must be a Uint8Array decoded from the base64url key.
    const subscribeArg = subscribe.mock.calls[0]![0] as { userVisibleOnly: boolean; applicationServerKey: Uint8Array };
    expect(subscribeArg.userVisibleOnly).toBe(true);
    expect(subscribeArg.applicationServerKey).toBeInstanceOf(Uint8Array);

    // Second fetch is the POST carrying the browser subscription JSON.
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [postUrl, postInit] = fetchMock.mock.calls[1]!;
    expect(postUrl).toBe("/api/v1/notifications/subscriptions");
    expect(JSON.parse((postInit as RequestInit).body as string)).toEqual(toJSON());
  });
});

describe("isPushSupported", () => {
  test("returns false when PushManager is absent", () => {
    vi.stubGlobal("navigator", { serviceWorker: {} });
    vi.stubGlobal("window", {});
    expect(isPushSupported()).toBe(false);
  });

  test("returns true when serviceWorker and PushManager are both present", () => {
    vi.stubGlobal("navigator", { serviceWorker: {} });
    vi.stubGlobal("window", { PushManager: class {} });
    expect(isPushSupported()).toBe(true);
  });
});

describe("checkPushSubscribed", () => {
  test("returns false without touching serviceWorker when unsupported", async () => {
    vi.stubGlobal("navigator", { serviceWorker: {} });
    vi.stubGlobal("window", {});
    await expect(checkPushSubscribed()).resolves.toBe(false);
  });

  test("returns false when the browser has no existing subscription", async () => {
    vi.stubGlobal("navigator", {
      serviceWorker: { ready: Promise.resolve({ pushManager: { getSubscription: vi.fn().mockResolvedValue(null) } }) },
    });
    vi.stubGlobal("window", { PushManager: class {} });
    await expect(checkPushSubscribed()).resolves.toBe(false);
  });

  test("returns true when the browser already has a subscription", async () => {
    vi.stubGlobal("navigator", {
      serviceWorker: {
        ready: Promise.resolve({ pushManager: { getSubscription: vi.fn().mockResolvedValue({ endpoint: "https://push.example.com/existing" }) } }),
      },
    });
    vi.stubGlobal("window", { PushManager: class {} });
    await expect(checkPushSubscribed()).resolves.toBe(true);
  });
});
