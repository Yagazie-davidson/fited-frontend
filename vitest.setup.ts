import "@testing-library/jest-dom/vitest";
import { afterEach, expect, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import * as axeMatchers from "vitest-axe/matchers";

// M6 a11y net: axe assertions available everywhere (helper in lib/test/axe.ts).
expect.extend(axeMatchers);

// jsdom ships no matchMedia; Framer Motion's useReducedMotion and any
// prefers-* query needs it. Default to "no preference" (not reduced) so the
// animated paths render in tests; individual tests can override.
if (!window.matchMedia) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

// Tests import `afterEach`/`describe`/`test` explicitly from "vitest" rather
// than using globals, so @testing-library/react's usual auto-cleanup (which
// relies on detecting a global `afterEach`) never registers on its own —
// without this, each `render()` call across a file's tests piles onto the
// same document body instead of getting torn down between tests.
afterEach(() => {
  cleanup();
});

// jsdom has no ResizeObserver and reports 0 layout sizes; stub both so canvas
// components that measure themselves can render a non-zero box under test.
if (!("ResizeObserver" in globalThis)) {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver = ResizeObserverStub;
}
Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, value: 300 });
Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, value: 400 });
