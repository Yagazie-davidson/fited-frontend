import { afterEach, describe, expect, test, vi } from "vitest";
import { uuidv7 } from "./uuidv7";

// The API rejects any client-supplied item id that is not a UUID v7 (F11):
// v4 (crypto.randomUUID) would scatter randomly through the id-DESC cursor and
// silently break "newest first" pagination. This generator is the optimistic-
// create path's id source, so it must produce genuinely v7-shaped, time-ordered
// ids — the same regex the API validates against.
const UUID_V7_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

afterEach(() => {
  vi.useRealTimers();
});

describe("uuidv7", () => {
  test("produces a string matching the API's UUID v7 validation regex", () => {
    for (let i = 0; i < 200; i++) {
      expect(uuidv7()).toMatch(UUID_V7_REGEX);
    }
  });

  test("sets the version nibble to 7 and the variant nibble to 8/9/a/b", () => {
    for (let i = 0; i < 200; i++) {
      const id = uuidv7();
      expect(id[14]).toBe("7"); // version nibble (start of 3rd group)
      expect(["8", "9", "a", "b"]).toContain(id[19].toLowerCase()); // variant nibble
    }
  });

  test("is canonically shaped: 36 chars with hyphens at 8/13/18/23", () => {
    const id = uuidv7();
    expect(id).toHaveLength(36);
    expect([id[8], id[13], id[18], id[23]]).toEqual(["-", "-", "-", "-"]);
  });

  test("encodes the current time so a later id sorts lexicographically after an earlier one", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2020-01-01T00:00:00.000Z"));
    const earlier = uuidv7();
    vi.setSystemTime(new Date("2026-07-13T00:00:00.000Z"));
    const later = uuidv7();

    expect(earlier < later).toBe(true);
  });

  test("does not collide across many rapid calls within a single millisecond", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-13T00:00:00.000Z"));
    const ids = new Set(Array.from({ length: 1000 }, () => uuidv7()));
    expect(ids.size).toBe(1000);
  });
});
