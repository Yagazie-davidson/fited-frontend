import { afterEach, describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expectNoAxeViolations } from "@/lib/test/axe";

const { dismiss } = vi.hoisted(() => ({ dismiss: vi.fn() }));

vi.mock("@/lib/pwa-gate", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/pwa-gate")>()),
  useGateState: vi.fn().mockReturnValue({ open: true, dismiss }),
  isDesktop: vi.fn().mockReturnValue(false),
}));
vi.mock("@/lib/install-prompt", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/install-prompt")>()),
  isIos: vi.fn().mockReturnValue(false),
  useInstallPrompt: vi.fn().mockReturnValue(null),
  clearInstallPrompt: vi.fn(),
}));

import { isDesktop, useGateState } from "@/lib/pwa-gate";
import { clearInstallPrompt, isIos, useInstallPrompt } from "@/lib/install-prompt";
import { PwaGate } from "./pwa-gate";

afterEach(() => {
  vi.mocked(useGateState).mockReturnValue({ open: true, dismiss });
  vi.mocked(isDesktop).mockReturnValue(false);
  vi.mocked(isIos).mockReturnValue(false);
  vi.mocked(useInstallPrompt).mockReturnValue(null);
});

describe("PwaGate", () => {
  test("renders nothing when the gate is closed", () => {
    vi.mocked(useGateState).mockReturnValue({ open: false, dismiss });
    const { container } = render(<PwaGate />);
    expect(container).toBeEmptyDOMElement();
  });

  test("desktop shows the QR (even if an install prompt exists)", async () => {
    vi.mocked(isDesktop).mockReturnValue(true);
    vi.mocked(useInstallPrompt).mockReturnValue({} as never);
    render(<PwaGate />);
    expect(await screen.findByRole("img", { name: /qr code/i })).toBeInTheDocument();
    expect(screen.getByText(/scan to open on your phone/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /install app/i })).not.toBeInTheDocument();
  });

  test("Android/Chromium mobile shows the native Install button", async () => {
    const promptEvent = {
      prompt: vi.fn().mockResolvedValue(undefined),
      userChoice: Promise.resolve({ outcome: "accepted" as const }),
    };
    vi.mocked(useInstallPrompt).mockReturnValue(promptEvent as never);
    const u = userEvent.setup();

    render(<PwaGate />);
    await u.click(screen.getByRole("button", { name: /install app/i }));

    expect(promptEvent.prompt).toHaveBeenCalled();
    await waitFor(() => expect(clearInstallPrompt).toHaveBeenCalled());
  });

  test("iOS Safari shows Share → Add to Home Screen instructions", () => {
    vi.mocked(isIos).mockReturnValue(true);
    render(<PwaGate />);
    expect(screen.getByText(/share → add to home screen/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /install app/i })).not.toBeInTheDocument();
  });

  test("other mobile shows the generic add-to-home fallback", () => {
    render(<PwaGate />); // not desktop, no prompt, not iOS
    expect(screen.getByText(/add to home screen via your browser menu/i)).toBeInTheDocument();
  });

  test("the escape calls dismiss", async () => {
    const u = userEvent.setup();
    render(<PwaGate />);
    await u.click(screen.getByRole("button", { name: /continue in browser/i }));
    expect(dismiss).toHaveBeenCalled();
  });

  test("no axe violations (iOS branch)", async () => {
    vi.mocked(isIos).mockReturnValue(true);
    const { container } = render(<PwaGate />);
    await expectNoAxeViolations(container);
  });
});
