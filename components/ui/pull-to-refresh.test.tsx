import { describe, expect, test } from "vitest";
import { isAtScrollTop, shouldCommitPull, shouldHandoffToDrag } from "./pull-to-refresh";

// The drag gesture itself (Framer's `drag` + real pointer capture) isn't
// simulated here — sheet.tsx's own drag-to-dismiss threshold isn't unit
// tested for the same reason (jsdom has no real pointer-capture/layout).
// These are the pure decision functions the gesture hands off to, so the
// thresholds themselves stay covered.

describe("shouldHandoffToDrag", () => {
  test("false below the hysteresis threshold", () => {
    expect(shouldHandoffToDrag(0, 9)).toBe(false);
  });

  test("true once net downward movement reaches the threshold", () => {
    expect(shouldHandoffToDrag(0, 10)).toBe(true);
  });

  test("false for upward movement (normal scroll-down-the-page gesture)", () => {
    expect(shouldHandoffToDrag(0, -20)).toBe(false);
  });

  test("false when the gesture is more horizontal than vertical", () => {
    expect(shouldHandoffToDrag(30, 12)).toBe(false);
  });

  test("true when vertical movement dominates, even with some horizontal drift", () => {
    expect(shouldHandoffToDrag(5, 15)).toBe(true);
  });
});

describe("shouldCommitPull", () => {
  test("false below both the offset and velocity thresholds", () => {
    expect(shouldCommitPull(40, 100)).toBe(false);
  });

  test("true once the pulled distance passes the offset threshold", () => {
    expect(shouldCommitPull(81, 0)).toBe(true);
  });

  test("true on a fast flick even if released before the offset threshold", () => {
    expect(shouldCommitPull(20, 401)).toBe(true);
  });

  test("false exactly at the thresholds (strictly greater-than)", () => {
    expect(shouldCommitPull(80, 400)).toBe(false);
  });
});

describe("isAtScrollTop", () => {
  test("true exactly at zero", () => {
    expect(isAtScrollTop(0)).toBe(true);
  });

  test("true for small residual drift within tolerance (Safari URL-bar/subpixel jitter)", () => {
    expect(isAtScrollTop(2)).toBe(true);
  });

  test("true for negative values from elastic overscroll bounce", () => {
    expect(isAtScrollTop(-5)).toBe(true);
  });

  test("false once scrolled meaningfully past the top", () => {
    expect(isAtScrollTop(3)).toBe(false);
  });
});
