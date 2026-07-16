import { afterEach, describe, expect, test, vi } from "vitest";
import cloudinaryLoader from "./cloudinary-loader";

const OLD_ENV = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

afterEach(() => {
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = OLD_ENV;
  vi.unstubAllEnvs();
});

describe("cloudinaryLoader", () => {
  test("builds an f_auto,q_auto,w_<width> delivery URL from the public id", () => {
    vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "dw-cloud");

    const url = cloudinaryLoader({ src: "w/u1/cut/abc123", width: 640 });

    expect(url).toBe(
      "https://res.cloudinary.com/dw-cloud/image/upload/f_auto,q_auto,w_640/w/u1/cut/abc123",
    );
  });

  test("uses an explicit quality when one is provided", () => {
    vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "dw-cloud");

    const url = cloudinaryLoader({ src: "w/u1/orig/x", width: 256, quality: 60 });

    expect(url).toContain("q_60");
    expect(url).toContain("w_256");
    expect(url).not.toContain("q_auto");
  });

  test("does not double-encode an already-plain public id path", () => {
    vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "dw-cloud");

    const url = cloudinaryLoader({ src: "w/u1/cut/abc", width: 100 });

    expect(url.endsWith("/w/u1/cut/abc")).toBe(true);
  });
});
