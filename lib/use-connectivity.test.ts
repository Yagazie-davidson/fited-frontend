import { afterEach, describe, expect, test, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useConnectivity } from "./use-connectivity";
import { clearConnectivityOverride, confirmOnline } from "./connectivity-store";
import * as apiClient from "./api-client";

vi.mock("./api-client", () => ({ apiRequest: vi.fn() }));

function setOnline(value: boolean) {
  Object.defineProperty(window.navigator, "onLine", { configurable: true, value });
}

afterEach(() => {
  setOnline(true);
  clearConnectivityOverride();
  vi.useRealTimers();
  vi.mocked(apiClient.apiRequest).mockReset();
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

  test("polls a lightweight probe while offline and self-heals once it succeeds, without waiting for the browser's online event or a manual pull-to-refresh", async () => {
    vi.useFakeTimers();
    setOnline(false);
    vi.mocked(apiClient.apiRequest).mockResolvedValue({ ok: true, data: undefined });

    const { result } = renderHook(() => useConnectivity());
    expect(result.current).toBe(false);
    expect(apiClient.apiRequest).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000);
    });

    expect(apiClient.apiRequest).toHaveBeenCalledWith("/api/v1/me");
    expect(result.current).toBe(true);
  });

  test("does not poll once already online", async () => {
    vi.useFakeTimers();
    renderHook(() => useConnectivity());

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });

    expect(apiClient.apiRequest).not.toHaveBeenCalled();
  });
});
