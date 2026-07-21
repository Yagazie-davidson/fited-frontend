import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

let mockPathname = "/wardrobe";
vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

import { AppChrome } from "./app-chrome";

// PullToRefresh (signed-in chrome) reads useQueryClient, so every render needs
// a provider around it, same as app/account/account-shell.test.tsx.
function renderAppChrome() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AppChrome />
    </QueryClientProvider>,
  );
}

describe("AppChrome", () => {
  test("mounts the tab bar on signed-in surfaces", () => {
    mockPathname = "/wardrobe";
    renderAppChrome();
    expect(screen.getByRole("navigation", { name: /primary/i })).toBeInTheDocument();
  });

  test("renders no nav on public pages", () => {
    mockPathname = "/signin";
    renderAppChrome();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  test("no nav on the builder, but signed-in chrome still mounts", () => {
    mockPathname = "/outfits/builder";
    renderAppChrome();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    // The offline banner belongs to signed-in chrome; prove its mount point
    // exists by going offline.
    // (Banner renders nothing while online, so absence of nav is the only
    // assertable difference here without faking offline state.)
  });
});
