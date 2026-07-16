import { describe, expect, it } from "vitest";
import { itemNo, tileAspect, tiltDegrees } from "./collage";

const TILTS = [-1.5, -0.75, 0, 0.75, 1.5];
const ASPECTS = ["aspect-[3/4]", "aspect-square", "aspect-[4/5]"];

describe("tiltDegrees", () => {
  it("returns a value from the fixed tilt set", () => {
    expect(TILTS).toContain(tiltDegrees("0197a3c2-1111-7000-8000-000000000001"));
  });

  it("is deterministic for the same id", () => {
    expect(tiltDegrees("abc")).toBe(tiltDegrees("abc"));
  });

  it("varies across ids", () => {
    const values = new Set(Array.from({ length: 40 }, (_, i) => tiltDegrees(`item-${i}`)));
    expect(values.size).toBeGreaterThan(1);
  });
});

describe("tileAspect", () => {
  it("returns one of the aspect classes, deterministically", () => {
    expect(ASPECTS).toContain(tileAspect("abc"));
    expect(tileAspect("abc")).toBe(tileAspect("abc"));
  });

  it("varies across ids", () => {
    const values = new Set(Array.from({ length: 40 }, (_, i) => tileAspect(`item-${i}`)));
    expect(values.size).toBeGreaterThan(1);
  });
});

describe("itemNo", () => {
  it("returns three zero-padded digits, deterministically", () => {
    expect(itemNo("abc")).toMatch(/^\d{3}$/);
    expect(itemNo("abc")).toBe(itemNo("abc"));
  });
});
