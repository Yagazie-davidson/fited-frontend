import { afterEach, describe, expect, test, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("@/lib/install-prompt", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/install-prompt")>()),
  isStandalone: vi.fn().mockReturnValue(true),
}));
import { isStandalone } from "@/lib/install-prompt";
import {
  FULL_CLIP_SRC,
  hasLaunchedBefore,
  LAUNCHED_BEFORE_KEY,
  markLaunchedBefore,
  SHORT_CLIP_SRC,
  useSplashGate,
} from "./splash-gate";

afterEach(() => {
  window.localStorage.clear();
  vi.mocked(isStandalone).mockReturnValue(true);
  vi.restoreAllMocks();
});

describe("launched-before persistence", () => {
  test("markLaunchedBefore then hasLaunchedBefore is true", () => {
    markLaunchedBefore();
    expect(hasLaunchedBefore()).toBe(true);
    expect(window.localStorage.getItem(LAUNCHED_BEFORE_KEY)).toBe("true");
  });

  test("no flag recorded → not launched before", () => {
    expect(hasLaunchedBefore()).toBe(false);
  });

  test("localStorage throwing on read (private mode) → not launched before, no throw", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("access denied");
    });
    expect(() => hasLaunchedBefore()).not.toThrow();
    expect(hasLaunchedBefore()).toBe(false);
  });

  test("markLaunchedBefore swallows a storage throw", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    expect(() => markLaunchedBefore()).not.toThrow();
  });
});

describe("useSplashGate", () => {
  test("opens with the full clip on a device's first cold start", () => {
    const { result } = renderHook(() => useSplashGate());
    expect(result.current.open).toBe(true);
    expect(result.current.videoSrc).toBe(FULL_CLIP_SRC);
  });

  test("opens with the short clip once the device has launched before", () => {
    markLaunchedBefore();
    const { result } = renderHook(() => useSplashGate());
    expect(result.current.open).toBe(true);
    expect(result.current.videoSrc).toBe(SHORT_CLIP_SRC);
  });

  test("stays closed in an ordinary browser tab", () => {
    vi.mocked(isStandalone).mockReturnValue(false);
    const { result } = renderHook(() => useSplashGate());
    expect(result.current.open).toBe(false);
  });

  test("dismiss() closes it and permanently persists the launched-before flag", () => {
    const { result } = renderHook(() => useSplashGate());
    expect(result.current.open).toBe(true);
    act(() => result.current.dismiss());
    expect(result.current.open).toBe(false);
    expect(hasLaunchedBefore()).toBe(true);
  });
});
