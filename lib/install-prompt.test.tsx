import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, render, renderHook } from "@testing-library/react";
import { InstallPromptListener } from "@/components/pwa/install-prompt-listener";
import {
  clearInstallPrompt,
  isIos,
  isStandalone,
  useInstallPrompt,
  type BeforeInstallPromptEvent,
} from "./install-prompt";

function fakePromptEvent(): BeforeInstallPromptEvent {
  return Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: vi.fn().mockResolvedValue(undefined),
    userChoice: Promise.resolve({ outcome: "dismissed" as const }),
  });
}

beforeEach(() => {
  clearInstallPrompt();
});

afterEach(() => {
  clearInstallPrompt();
});

describe("install prompt store", () => {
  test("hook returns null before any event", () => {
    const { result } = renderHook(() => useInstallPrompt());
    expect(result.current).toBeNull();
  });

  test("listener captures beforeinstallprompt (and preventDefaults it) for later use", () => {
    render(<InstallPromptListener />);
    const { result } = renderHook(() => useInstallPrompt());

    const event = fakePromptEvent();
    act(() => {
      window.dispatchEvent(event);
    });

    expect(result.current).toBe(event);
    expect(event.defaultPrevented).toBe(true);
  });

  test("clearInstallPrompt resets the store", () => {
    render(<InstallPromptListener />);
    const { result } = renderHook(() => useInstallPrompt());
    act(() => {
      window.dispatchEvent(fakePromptEvent());
    });
    expect(result.current).not.toBeNull();

    act(() => {
      clearInstallPrompt();
    });
    expect(result.current).toBeNull();
  });
});

describe("isStandalone", () => {
  test("true when display-mode: standalone matches", () => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === "(display-mode: standalone)",
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    expect(isStandalone()).toBe(true);
    window.matchMedia = original;
  });

  test("false in a plain browser tab", () => {
    expect(isStandalone()).toBe(false);
  });
});

describe("isIos", () => {
  test("matches iPhone user agents", () => {
    const original = navigator.userAgent;
    Object.defineProperty(window.navigator, "userAgent", {
      configurable: true,
      value: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
    });
    expect(isIos()).toBe(true);
    Object.defineProperty(window.navigator, "userAgent", { configurable: true, value: original });
  });

  test("does not match desktop user agents", () => {
    expect(isIos()).toBe(false);
  });
});
