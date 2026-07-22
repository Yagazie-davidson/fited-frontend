import { afterEach, describe, expect, test, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("@/lib/install-prompt", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/install-prompt")>()),
  isStandalone: vi.fn().mockReturnValue(false),
}));
import { isStandalone } from "@/lib/install-prompt";
import {
  DISMISS_KEY,
  DISMISS_WINDOW_MS,
  dismissGate,
  isDesktop,
  isGateDismissed,
  isMobile,
  useGateState,
} from "./pwa-gate";

function setUserAgent(ua: string) {
  Object.defineProperty(window.navigator, "userAgent", { configurable: true, value: ua });
}

afterEach(() => {
  window.localStorage.clear();
  vi.mocked(isStandalone).mockReturnValue(false);
  vi.restoreAllMocks();
  setUserAgent("Mozilla/5.0 (Macintosh)"); // desktop default
});

describe("dismissal persistence", () => {
  test("dismissGate then isGateDismissed is true", () => {
    dismissGate();
    expect(isGateDismissed()).toBe(true);
    expect(window.localStorage.getItem(DISMISS_KEY)).not.toBeNull();
  });

  test("a dismissal older than the window is expired", () => {
    const old = Date.now() - DISMISS_WINDOW_MS - 1000;
    window.localStorage.setItem(DISMISS_KEY, String(old));
    expect(isGateDismissed()).toBe(false);
  });

  test("no dismissal recorded → not dismissed", () => {
    expect(isGateDismissed()).toBe(false);
  });

  test("garbage value → not dismissed", () => {
    window.localStorage.setItem(DISMISS_KEY, "not-a-number");
    expect(isGateDismissed()).toBe(false);
  });

  test("localStorage throwing (private mode) → not dismissed, no throw", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("access denied");
    });
    expect(() => isGateDismissed()).not.toThrow();
    expect(isGateDismissed()).toBe(false);
  });
});

describe("device class", () => {
  test("iPhone UA is mobile, not desktop", () => {
    setUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)");
    expect(isMobile()).toBe(true);
    expect(isDesktop()).toBe(false);
  });

  test("Android UA is mobile", () => {
    setUserAgent("Mozilla/5.0 (Linux; Android 14) Mobile");
    expect(isMobile()).toBe(true);
  });

  test("desktop macOS UA is desktop", () => {
    setUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)");
    expect(isDesktop()).toBe(true);
  });
});

describe("useGateState", () => {
  test("opens after mount when not standalone and not dismissed", () => {
    const { result } = renderHook(() => useGateState());
    expect(result.current.open).toBe(true);
  });

  test("stays closed when running standalone", () => {
    vi.mocked(isStandalone).mockReturnValue(true);
    const { result } = renderHook(() => useGateState());
    expect(result.current.open).toBe(false);
  });

  test("stays closed when already dismissed within the window", () => {
    window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    const { result } = renderHook(() => useGateState());
    expect(result.current.open).toBe(false);
  });

  test("dismiss() closes it and persists", () => {
    const { result } = renderHook(() => useGateState());
    expect(result.current.open).toBe(true);
    act(() => result.current.dismiss());
    expect(result.current.open).toBe(false);
    expect(isGateDismissed()).toBe(true);
  });
});
