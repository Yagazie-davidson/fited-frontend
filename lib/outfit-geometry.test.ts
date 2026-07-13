import { describe, expect, test } from "vitest";
import {
  CANVAS_ASPECT,
  clampPos,
  clampScale,
  normalizeRotation,
  centerToPixel,
  pixelToCenter,
  deltaToCenter,
  itemBaseWidthPx,
  scaleFromHandle,
  rotationFromHandle,
  type Box,
} from "./outfit-geometry";

const box: Box = { width: 300, height: 400 }; // a 3:4 canvas

describe("CANVAS_ASPECT", () => {
  test("is portrait 3:4 (mirrors the API constant)", () => {
    expect(CANVAS_ASPECT).toEqual({ width: 3, height: 4 });
  });
});

describe("clamps", () => {
  test("position clamps to [-0.5, 1.5]", () => {
    expect(clampPos(-2)).toBe(-0.5);
    expect(clampPos(9)).toBe(1.5);
    expect(clampPos(0.3)).toBe(0.3);
  });
  test("scale clamps to [0.1, 5]", () => {
    expect(clampScale(0)).toBe(0.1);
    expect(clampScale(99)).toBe(5);
    expect(clampScale(1.4)).toBe(1.4);
  });
});

describe("normalizeRotation", () => {
  test("wraps into (-180, 180]", () => {
    expect(normalizeRotation(0)).toBe(0);
    expect(normalizeRotation(370)).toBe(10);
    expect(normalizeRotation(-190)).toBe(170);
    expect(normalizeRotation(540)).toBe(180);
  });
});

describe("center<->pixel", () => {
  test("center (0.5,0.5) maps to the box centre and back", () => {
    expect(centerToPixel({ x: 0.5, y: 0.5 }, box)).toEqual({ x: 150, y: 200 });
    expect(pixelToCenter({ x: 150, y: 200 }, box)).toEqual({ x: 0.5, y: 0.5 });
  });
  test("pixel delta converts to a normalized delta", () => {
    expect(deltaToCenter(30, 40, box)).toEqual({ x: 0.1, y: 0.1 });
  });
});

describe("itemBaseWidthPx", () => {
  test("is 40% of the canvas width", () => {
    expect(itemBaseWidthPx(box)).toBe(120);
  });
});

describe("scaleFromHandle", () => {
  test("scale 1 when the pointer sits on the base corner distance", () => {
    // baseHalfDiag for a 120px-wide square item ≈ 84.85
    expect(scaleFromHandle({ x: 0, y: 0 }, { x: 60, y: 60 }, 84.8528)).toBeCloseTo(1, 2);
    expect(scaleFromHandle({ x: 0, y: 0 }, { x: 120, y: 120 }, 84.8528)).toBeCloseTo(2, 2);
  });
});

describe("rotationFromHandle", () => {
  test("0° when the pointer is directly below the centre (handle at bottom)", () => {
    expect(rotationFromHandle({ x: 0, y: 0 }, { x: 0, y: 50 })).toBeCloseTo(0, 4);
  });
  test("90° when the pointer is to the left", () => {
    expect(rotationFromHandle({ x: 0, y: 0 }, { x: 50, y: 0 })).toBeCloseTo(90, 4);
  });
});
