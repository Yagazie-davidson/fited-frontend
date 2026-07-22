import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import { QrCode } from "./qr-code";

describe("QrCode", () => {
  test("renders an accessible SVG with drawn modules", () => {
    render(<QrCode value="https://wardrobe.example" />);
    const svg = screen.getByRole("img", { name: /qr code/i });
    expect(svg.tagName.toLowerCase()).toBe("svg");
    // The dark modules are drawn as a single non-empty <path>.
    const path = svg.querySelector("path");
    expect(path).not.toBeNull();
    expect(path?.getAttribute("d")?.length ?? 0).toBeGreaterThan(0);
  });

  test("different values produce different module paths", () => {
    const { container: a } = render(<QrCode value="https://a.example" />);
    const { container: b } = render(<QrCode value="https://b.example" />);
    const da = a.querySelector("path")?.getAttribute("d");
    const db = b.querySelector("path")?.getAttribute("d");
    expect(da).not.toEqual(db);
  });
});
