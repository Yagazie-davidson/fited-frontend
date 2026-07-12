import { describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AccountShell } from "./account-shell";
import * as apiClient from "@/lib/api-client";

vi.mock("@/lib/api-client", () => ({
  signOut: vi.fn(),
  signOutAll: vi.fn(),
  deleteAccount: vi.fn(),
}));

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

const user = {
  id: "1",
  email: "person@example.com",
  emailVerified: true,
  displayName: "Person",
  avatarUrl: null,
};

describe("AccountShell", () => {
  test("shows the signed-in user's email", () => {
    render(<AccountShell user={user} />);

    expect(screen.getByText("person@example.com")).toBeInTheDocument();
  });

  test("signs out and navigates to /signin", async () => {
    vi.mocked(apiClient.signOut).mockResolvedValue({ ok: true, data: undefined });
    const u = userEvent.setup();

    render(<AccountShell user={user} />);
    await u.click(screen.getByRole("button", { name: /^sign out$/i }));

    expect(apiClient.signOut).toHaveBeenCalled();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/signin"));
  });

  test("signs out everywhere and navigates to /signin", async () => {
    vi.mocked(apiClient.signOutAll).mockResolvedValue({ ok: true, data: undefined });
    const u = userEvent.setup();

    render(<AccountShell user={user} />);
    await u.click(screen.getByRole("button", { name: /sign out everywhere/i }));

    expect(apiClient.signOutAll).toHaveBeenCalled();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/signin"));
  });

  test("shows an error message inline and does not navigate when sign-out fails", async () => {
    vi.mocked(apiClient.signOut).mockResolvedValue({
      ok: false,
      code: "INTERNAL",
      message: "Something went wrong. Try again.",
    });
    const u = userEvent.setup();

    render(<AccountShell user={user} />);
    await u.click(screen.getByRole("button", { name: /^sign out$/i }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/something went wrong/i));
    expect(push).not.toHaveBeenCalled();
  });

  test("delete account requires typing a confirmation phrase before it's enabled", async () => {
    const u = userEvent.setup();
    render(<AccountShell user={user} />);

    await u.click(screen.getByRole("button", { name: /delete account/i }));

    const confirmButton = screen.getByRole("button", { name: /permanently delete/i });
    expect(confirmButton).toBeDisabled();

    await u.type(screen.getByLabelText(/type/i), "delete my account");
    expect(confirmButton).toBeEnabled();
  });

  test("an incorrect confirmation phrase keeps the delete button disabled", async () => {
    const u = userEvent.setup();
    render(<AccountShell user={user} />);

    await u.click(screen.getByRole("button", { name: /delete account/i }));
    await u.type(screen.getByLabelText(/type/i), "delete my accnt");

    expect(screen.getByRole("button", { name: /permanently delete/i })).toBeDisabled();
    expect(apiClient.deleteAccount).not.toHaveBeenCalled();
  });

  test("confirming deletion calls the API and navigates to /signin", async () => {
    vi.mocked(apiClient.deleteAccount).mockResolvedValue({ ok: true, data: undefined });
    const u = userEvent.setup();

    render(<AccountShell user={user} />);
    await u.click(screen.getByRole("button", { name: /delete account/i }));
    await u.type(screen.getByLabelText(/type/i), "delete my account");
    await u.click(screen.getByRole("button", { name: /permanently delete/i }));

    expect(apiClient.deleteAccount).toHaveBeenCalled();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/signin"));
  });

  test("cancel returns to the normal view without deleting", async () => {
    const u = userEvent.setup();
    render(<AccountShell user={user} />);

    await u.click(screen.getByRole("button", { name: /delete account/i }));
    await u.click(screen.getByRole("button", { name: /cancel/i }));

    expect(screen.queryByLabelText(/type/i)).not.toBeInTheDocument();
    expect(apiClient.deleteAccount).not.toHaveBeenCalled();
  });
});
