import { afterEach, describe, expect, test, vi } from "vitest";
import {
  clearConnectivityOverride,
  confirmOnline,
  getConnectivityOverride,
  subscribeConnectivityOverride,
} from "./connectivity-store";

afterEach(() => {
  clearConnectivityOverride();
});

describe("connectivity-store", () => {
  test("starts unconfirmed", () => {
    expect(getConnectivityOverride()).toBe(false);
  });

  test("confirmOnline flips the flag and notifies subscribers", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeConnectivityOverride(listener);

    confirmOnline();

    expect(getConnectivityOverride()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  test("confirmOnline is a no-op (no extra notifications) once already confirmed", () => {
    confirmOnline();
    const listener = vi.fn();
    const unsubscribe = subscribeConnectivityOverride(listener);

    confirmOnline();

    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  test("clearConnectivityOverride resets the flag and notifies subscribers", () => {
    confirmOnline();
    const listener = vi.fn();
    const unsubscribe = subscribeConnectivityOverride(listener);

    clearConnectivityOverride();

    expect(getConnectivityOverride()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  test("unsubscribed listeners stop receiving notifications", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeConnectivityOverride(listener);
    unsubscribe();

    confirmOnline();

    expect(listener).not.toHaveBeenCalled();
  });
});
