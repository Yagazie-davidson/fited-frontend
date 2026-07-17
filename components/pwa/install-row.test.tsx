import { afterEach, describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/lib/install-prompt", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/install-prompt")>();
  return {
    ...actual,
    isStandalone: vi.fn().mockReturnValue(false),
    isIos: vi.fn().mockReturnValue(false),
    useInstallPrompt: vi.fn().mockReturnValue(null),
    clearInstallPrompt: vi.fn(),
  };
});
import { clearInstallPrompt, isIos, isStandalone, useInstallPrompt } from "@/lib/install-prompt";
import { InstallRow } from "./install-row";

afterEach(() => {
  vi.mocked(isStandalone).mockReturnValue(false);
  vi.mocked(isIos).mockReturnValue(false);
  vi.mocked(useInstallPrompt).mockReturnValue(null);
});

describe("InstallRow", () => {
  test("renders nothing when already installed (standalone)", () => {
    vi.mocked(isStandalone).mockReturnValue(true);
    const { container } = render(<InstallRow />);
    expect(container).toBeEmptyDOMElement();
  });

  test("captured prompt → Install app button that triggers the native prompt", async () => {
    const promptEvent = {
      prompt: vi.fn().mockResolvedValue(undefined),
      userChoice: Promise.resolve({ outcome: "accepted" as const }),
    };
    vi.mocked(useInstallPrompt).mockReturnValue(promptEvent as never);
    const u = userEvent.setup();

    render(<InstallRow />);
    await u.click(screen.getByRole("button", { name: /install app/i }));

    expect(promptEvent.prompt).toHaveBeenCalled();
    await waitFor(() => expect(clearInstallPrompt).toHaveBeenCalled());
  });

  test("no prompt on iOS → Add to Home Screen instructions", () => {
    vi.mocked(isIos).mockReturnValue(true);
    render(<InstallRow />);
    expect(screen.getByText(/share → add to home screen/i)).toBeInTheDocument();
  });

  test("no prompt, not iOS → renders nothing", () => {
    const { container } = render(<InstallRow />);
    expect(container).toBeEmptyDOMElement();
  });
});
