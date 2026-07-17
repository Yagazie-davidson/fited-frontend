import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";

let mockPathname = "/wardrobe";
vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

import { TabBar, isSignedInRoute, isTabBarRoute } from "./tab-bar";
import { expectNoAxeViolations } from "@/lib/test/axe";

describe("isSignedInRoute", () => {
  test.each(["/wardrobe", "/outfits", "/account", "/outfits/builder", "/wardrobe/anything"])(
    "%s is signed-in",
    (path) => {
      expect(isSignedInRoute(path)).toBe(true);
    },
  );

  test.each(["/", "/signin", "/auth/verify", "/~offline", "/accounts"])("%s is not", (path) => {
    expect(isSignedInRoute(path)).toBe(false);
  });
});

describe("isTabBarRoute", () => {
  test.each(["/wardrobe", "/outfits", "/account", "/outfits/abc"])("%s shows the bar", (path) => {
    expect(isTabBarRoute(path)).toBe(true);
  });

  test.each(["/outfits/builder", "/", "/signin", "/auth/verify", "/~offline"])(
    "%s hides the bar",
    (path) => {
      expect(isTabBarRoute(path)).toBe(false);
    },
  );
});

describe("TabBar", () => {
  test("renders three tabs with aria-current on the active one", () => {
    mockPathname = "/wardrobe";
    render(<TabBar />);

    const nav = screen.getByRole("navigation", { name: /primary/i });
    expect(nav).toBeInTheDocument();

    const wardrobe = screen.getByRole("link", { name: /wardrobe/i });
    const outfits = screen.getByRole("link", { name: /outfits/i });
    const settings = screen.getByRole("link", { name: /settings/i });

    expect(wardrobe).toHaveAttribute("aria-current", "page");
    expect(outfits).not.toHaveAttribute("aria-current");
    expect(settings).not.toHaveAttribute("aria-current");
    expect(settings).toHaveAttribute("href", "/account");
  });

  test("renders nothing on the builder", () => {
    mockPathname = "/outfits/builder";
    const { container } = render(<TabBar />);
    expect(container).toBeEmptyDOMElement();
  });

  test("renders nothing on signin", () => {
    mockPathname = "/signin";
    const { container } = render(<TabBar />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("accessibility", () => {
  test("has no axe violations", async () => {
    mockPathname = "/wardrobe";
    const { container } = render(<TabBar />);
    await expectNoAxeViolations(container);
  });
});
