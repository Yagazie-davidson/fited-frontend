import { describe, expect, it } from "vitest";
import { itemNo } from "./collage";

describe("itemNo", () => {
  it("returns three zero-padded digits, deterministically", () => {
    expect(itemNo("abc")).toMatch(/^\d{3}$/);
    expect(itemNo("abc")).toBe(itemNo("abc"));
  });

  it("varies across ids", () => {
    const values = new Set(Array.from({ length: 40 }, (_, i) => itemNo(`item-${i}`)));
    expect(values.size).toBeGreaterThan(1);
  });
});
