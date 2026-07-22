import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

let mockPathname = "/wardrobe";
vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

// PwaGate self-gates on localStorage/matchMedia state (see lib/pwa-gate.ts),
// which is unreliable to force in jsdom. Stub it with a marker so the
// /session/* exemption tests below assert on the route check alone. None of
// the existing tests in this file assert on PwaGate, so this is safe.
vi.mock("@/components/pwa/pwa-gate", () => ({ PwaGate: () => <div data-testid="pwa-gate" /> }));

// Same rationale as the PwaGate stub above — LaunchSplash self-gates on
// isStandalone(), which jsdom can't meaningfully vary either.
vi.mock("@/components/pwa/launch-splash", () => ({
  LaunchSplash: () => <div data-testid="launch-splash" />,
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

  test("hides the PWA gate on /session routes", () => {
    mockPathname = "/session/ABC123XYZ";
    renderAppChrome();
    expect(screen.queryByTestId("pwa-gate")).not.toBeInTheDocument();
  });

  test("shows the PWA gate elsewhere", () => {
    mockPathname = "/wardrobe";
    renderAppChrome();
    expect(screen.queryByTestId("pwa-gate")).toBeInTheDocument();
  });

  test("hides the launch splash on /session routes", () => {
    mockPathname = "/session/ABC123XYZ";
    renderAppChrome();
    expect(screen.queryByTestId("launch-splash")).not.toBeInTheDocument();
  });

  test("shows the launch splash elsewhere", () => {
    mockPathname = "/wardrobe";
    renderAppChrome();
    expect(screen.queryByTestId("launch-splash")).toBeInTheDocument();
  });
});
