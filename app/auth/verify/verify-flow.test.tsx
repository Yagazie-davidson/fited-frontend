import { describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { VerifyFlow } from "./verify-flow";
import * as apiClient from "@/lib/api-client";

vi.mock("@/lib/api-client", () => ({
  checkMagicLinkToken: vi.fn(),
  consumeMagicLinkToken: vi.fn(),
}));

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

describe("VerifyFlow", () => {
  test("shows the invalid state immediately when there is no token, without calling the API", () => {
    render(<VerifyFlow token={null} />);

    expect(screen.getByRole("alert")).toHaveTextContent(/invalid/i);
    expect(screen.getByRole("link", { name: /request a new link/i })).toHaveAttribute(
      "href",
      "/signin",
    );
    expect(apiClient.checkMagicLinkToken).not.toHaveBeenCalled();
  });

  test("checks the token on mount, then shows a Continue button (does not auto-consume)", async () => {
    vi.mocked(apiClient.checkMagicLinkToken).mockResolvedValue({
      ok: true,
      data: { status: "valid" },
    });

    render(<VerifyFlow token="the-token" />);

    expect(apiClient.checkMagicLinkToken).toHaveBeenCalledWith("the-token");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /continue/i })).toBeInTheDocument(),
    );
    // the anti-prefetch defense: consuming only ever happens on an explicit click
    expect(apiClient.consumeMagicLinkToken).not.toHaveBeenCalled();
  });

  test("clicking Continue consumes the token and navigates to /account on success", async () => {
    vi.mocked(apiClient.checkMagicLinkToken).mockResolvedValue({
      ok: true,
      data: { status: "valid" },
    });
    vi.mocked(apiClient.consumeMagicLinkToken).mockResolvedValue({
      ok: true,
      data: {
        user: {
          id: "1",
          email: "person@example.com",
          emailVerified: true,
          displayName: null,
          avatarUrl: null,
        },
      },
    });
    const user = userEvent.setup();

    render(<VerifyFlow token="the-token" />);

    await user.click(await screen.findByRole("button", { name: /continue/i }));

    expect(apiClient.consumeMagicLinkToken).toHaveBeenCalledWith("the-token");
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/account"));
  });

  test("shows the expired state when the check reports an expired token", async () => {
    vi.mocked(apiClient.checkMagicLinkToken).mockResolvedValue({
      ok: true,
      data: { status: "expired" },
    });

    render(<VerifyFlow token="the-token" />);

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/expired/i));
    expect(apiClient.consumeMagicLinkToken).not.toHaveBeenCalled();
  });

  test("shows the invalid state when the check reports an invalid token", async () => {
    vi.mocked(apiClient.checkMagicLinkToken).mockResolvedValue({
      ok: true,
      data: { status: "invalid" },
    });

    render(<VerifyFlow token="the-token" />);

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/invalid/i));
  });

  test("shows an error state when the check request itself fails", async () => {
    vi.mocked(apiClient.checkMagicLinkToken).mockResolvedValue({
      ok: false,
      code: "RATE_LIMITED",
      message: "Too many verification attempts. Request a new link and try again.",
    });

    render(<VerifyFlow token="the-token" />);

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/too many verification attempts/i),
    );
  });

  test("falls back to the expired state if consuming races and the token expired in the meantime", async () => {
    vi.mocked(apiClient.checkMagicLinkToken).mockResolvedValue({
      ok: true,
      data: { status: "valid" },
    });
    vi.mocked(apiClient.consumeMagicLinkToken).mockResolvedValue({
      ok: false,
      code: "MAGIC_LINK_EXPIRED",
      message: "This link has expired. Request a new one.",
    });
    const user = userEvent.setup();

    render(<VerifyFlow token="the-token" />);

    await user.click(await screen.findByRole("button", { name: /continue/i }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/expired/i));
    expect(replace).not.toHaveBeenCalled();
  });
});
