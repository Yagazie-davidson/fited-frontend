import { afterEach, describe, expect, test } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useConnectivity } from "./use-connectivity";
import { clearConnectivityOverride, confirmOnline } from "./connectivity-store";

function setOnline(value: boolean) {
  Object.defineProperty(window.navigator, "onLine", { configurable: true, value });
}

afterEach(() => {
  setOnline(true);
  clearConnectivityOverride();
});

describe("useConnectivity", () => {
  test("mirrors navigator.onLine when there is no override", () => {
    setOnline(false);
    const { result } = renderHook(() => useConnectivity());
    expect(result.current).toBe(false);
  });

  test("a confirmed override reports online even while navigator.onLine is false", () => {
    setOnline(false);
    const { result } = renderHook(() => useConnectivity());
    expect(result.current).toBe(false);

    act(() => {
      confirmOnline();
    });

    expect(result.current).toBe(true);
  });

  test("the browser's own offline event clears a stale override rather than being masked by it", () => {
    setOnline(false);
    act(() => {
      confirmOnline();
    });
    const { result } = renderHook(() => useConnectivity());
    expect(result.current).toBe(true);

    act(() => {
      window.dispatchEvent(new Event("offline"));
    });

    expect(result.current).toBe(false);
  });
});
