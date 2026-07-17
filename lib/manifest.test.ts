import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

const root = join(__dirname, "..");
const manifest = JSON.parse(readFileSync(join(root, "public/manifest.webmanifest"), "utf8")) as {
  id: string;
  scope: string;
  start_url: string;
  display: string;
  background_color: string;
  theme_color: string;
  icons: { src: string; sizes: string; type: string; purpose?: string }[];
};

// Lighthouse 12 removed the PWA category (spec §8), so installability is
// asserted here instead: the fields and files Chromium's install criteria
// need. The actual install flow remains a documented manual check.
describe("web app manifest", () => {
  test("identity + entry", () => {
    expect(manifest.id).toBe("/");
    expect(manifest.scope).toBe("/");
    expect(manifest.start_url).toBe("/wardrobe");
    expect(manifest.display).toBe("standalone");
    expect(manifest.background_color).toBe("#f4f4f2");
    expect(manifest.theme_color).toBe("#f4f4f2");
  });

  test("icons: 192 + 512 + maskable, all files on disk", () => {
    const sizes = manifest.icons.map((icon) => icon.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
    expect(manifest.icons.some((icon) => icon.purpose === "maskable")).toBe(true);
    for (const icon of manifest.icons) {
      expect(existsSync(join(root, "public", icon.src)), icon.src).toBe(true);
    }
    expect(existsSync(join(root, "public/icons/apple-touch-icon.png"))).toBe(true);
  });
});
