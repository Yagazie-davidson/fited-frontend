import { afterEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SwUpdateToast } from "./sw-update-toast";

function fakeServiceWorker() {
  const waiting = { postMessage: vi.fn() };
  const registration = { waiting, addEventListener: vi.fn(), installing: null };
  const container = {
    getRegistration: vi.fn().mockResolvedValue(registration),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  Object.defineProperty(window.navigator, "serviceWorker", {
    configurable: true,
    value: container,
  });
  return { waiting, registration, container };
}

afterEach(() => {
  // Leave later tests a jsdom without a serviceWorker, matching reality.
  delete (window.navigator as { serviceWorker?: unknown }).serviceWorker;
});

describe("SwUpdateToast", () => {
  test("shows the new-version toast when a worker is waiting", async () => {
    fakeServiceWorker();
    render(<SwUpdateToast />);
    expect(await screen.findByText(/new version available/i)).toBeInTheDocument();
  });

  test("Reload posts SKIP_WAITING to the waiting worker", async () => {
    const { waiting } = fakeServiceWorker();
    const u = userEvent.setup();
    render(<SwUpdateToast />);

    await u.click(await screen.findByRole("button", { name: /reload/i }));

    expect(waiting.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
  });

  test("renders nothing when the browser has no service worker support", () => {
    const { container } = render(<SwUpdateToast />);
    expect(container).toBeEmptyDOMElement();
  });
});
