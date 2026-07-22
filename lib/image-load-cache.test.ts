import { afterEach, describe, expect, test } from "vitest";
import { hasLoadedOnce, markLoaded, resetImageLoadCache } from "./image-load-cache";

describe("image-load-cache", () => {
  afterEach(() => {
    resetImageLoadCache();
  });

  test("a public id is not marked loaded until markLoaded is called", () => {
    expect(hasLoadedOnce("w/u/cut/i1")).toBe(false);
  });

  test("markLoaded makes hasLoadedOnce true for that public id only", () => {
    markLoaded("w/u/cut/i1");
    expect(hasLoadedOnce("w/u/cut/i1")).toBe(true);
    expect(hasLoadedOnce("w/u/cut/other")).toBe(false);
  });

  test("resetImageLoadCache clears prior marks", () => {
    markLoaded("w/u/cut/i1");
    resetImageLoadCache();
    expect(hasLoadedOnce("w/u/cut/i1")).toBe(false);
  });
});
