import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { HomeContent } from "./home-content";
import { expectNoAxeViolations } from "@/lib/test/axe";

describe("HomeContent", () => {
  test("shows a Sign in link pointing at /signin for anonymous visitors", () => {
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));

    render(<HomeContent />);

    expect(screen.getByRole("link", { name: /sign in/i })).toHaveAttribute("href", "/signin");

    vi.unstubAllGlobals();
  });

  test("shows the wordmark", () => {
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));

    render(<HomeContent />);

    expect(screen.getByRole("heading", { level: 1, name: /digital wardrobe/i })).toBeInTheDocument();

    vi.unstubAllGlobals();
  });
});

describe("accessibility", () => {
  test("has no axe violations", async () => {
    const { container } = render(<HomeContent />);
    await expectNoAxeViolations(container);
  });
});
