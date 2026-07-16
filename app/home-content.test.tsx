import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { HomeContent } from "./home-content";

describe("HomeContent", () => {
  test("shows a Sign in link pointing at /signin for anonymous visitors", () => {
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));

    render(<HomeContent />);

    expect(screen.getByRole("link", { name: /sign in/i })).toHaveAttribute("href", "/signin");

    vi.unstubAllGlobals();
  });

  test("shows the editorial kicker line", () => {
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));

    render(<HomeContent />);

    expect(screen.getByText("Your closet, digitized")).toBeInTheDocument();

    vi.unstubAllGlobals();
  });
});
