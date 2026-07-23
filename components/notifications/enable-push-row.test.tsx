import { afterEach, describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/lib/push", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/push")>();
  return {
    ...actual,
    isPushSupported: vi.fn().mockReturnValue(true),
    checkPushSubscribed: vi.fn().mockResolvedValue(false),
    subscribeToPush: vi.fn(),
  };
});
import { checkPushSubscribed, isPushSupported, subscribeToPush } from "@/lib/push";
import { EnablePushRow } from "./enable-push-row";

afterEach(() => {
  vi.mocked(isPushSupported).mockReturnValue(true);
  vi.mocked(checkPushSubscribed).mockResolvedValue(false);
  vi.mocked(subscribeToPush).mockReset();
});

describe("EnablePushRow", () => {
  test("renders nothing when push is unsupported", () => {
    vi.mocked(isPushSupported).mockReturnValue(false);
    const { container } = render(<EnablePushRow />);
    expect(container).toBeEmptyDOMElement();
  });

  test("shows an Enable notifications button when supported and not yet subscribed", async () => {
    render(<EnablePushRow />);
    expect(await screen.findByRole("button", { name: /enable notifications/i })).toBeInTheDocument();
  });

  test("shows Notifications enabled (no button) when already subscribed", async () => {
    vi.mocked(checkPushSubscribed).mockResolvedValue(true);
    render(<EnablePushRow />);
    expect(await screen.findByText(/notifications enabled/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /enable notifications/i })).not.toBeInTheDocument();
  });

  test("clicking the button subscribes and flips to Notifications enabled on success", async () => {
    vi.mocked(subscribeToPush).mockResolvedValue({ ok: true });
    const u = userEvent.setup();
    render(<EnablePushRow />);
    await u.click(await screen.findByRole("button", { name: /enable notifications/i }));

    expect(subscribeToPush).toHaveBeenCalled();
    await waitFor(() => expect(screen.getByText(/notifications enabled/i)).toBeInTheDocument());
  });

  test("shows an inline error and keeps the button when subscribing fails", async () => {
    vi.mocked(subscribeToPush).mockResolvedValue({ ok: false, reason: "denied", message: "Notification permission was not granted." });
    const u = userEvent.setup();
    render(<EnablePushRow />);
    await u.click(await screen.findByRole("button", { name: /enable notifications/i }));

    expect(await screen.findByText("Notification permission was not granted.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /enable notifications/i })).toBeInTheDocument();
  });
});
