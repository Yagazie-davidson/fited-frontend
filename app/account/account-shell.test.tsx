import { describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AccountShell } from "./account-shell";
import * as apiClient from "@/lib/api-client";
import { purgeLocalData } from "@/lib/purge-local-data";
import { expectNoAxeViolations } from "@/lib/test/axe";

vi.mock("@/lib/api-client", () => ({
  signOut: vi.fn(),
  signOutAll: vi.fn(),
  deleteAccount: vi.fn(),
  updateProfile: vi.fn(),
}));

vi.mock("@/lib/app-version", () => ({ APP_VERSION: "test-ver" }));

vi.mock("@/lib/purge-local-data", () => ({
  purgeLocalData: vi.fn().mockResolvedValue(undefined),
}));

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

const user: import("@/lib/session").ApiSessionUser = {
  id: "1",
  email: "person@example.com",
  emailVerified: true,
  displayName: "Person",
  avatarUrl: null,
};

// AccountShell reads the query client (purge-on-sign-out, M6), so every
// render needs a provider around it.
function renderShell(overrides: Partial<typeof user> = {}) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AccountShell user={{ ...user, ...overrides }} />
    </QueryClientProvider>,
  );
}

describe("AccountShell", () => {
  test("shows the signed-in user's email", () => {
    renderShell();

    expect(screen.getByText("person@example.com")).toBeInTheDocument();
  });

  test("signs out and navigates to /signin", async () => {
    vi.mocked(apiClient.signOut).mockResolvedValue({ ok: true, data: undefined });
    const u = userEvent.setup();

    renderShell();
    await u.click(screen.getByRole("button", { name: /^sign out$/i }));

    expect(apiClient.signOut).toHaveBeenCalled();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/signin"));
  });

  test("signs out everywhere and navigates to /signin", async () => {
    vi.mocked(apiClient.signOutAll).mockResolvedValue({ ok: true, data: undefined });
    const u = userEvent.setup();

    renderShell();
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

    renderShell();
    await u.click(screen.getByRole("button", { name: /^sign out$/i }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/something went wrong/i));
    expect(push).not.toHaveBeenCalled();
  });

  test("delete account requires typing a confirmation phrase before it's enabled", async () => {
    const u = userEvent.setup();
    renderShell();

    await u.click(screen.getByRole("button", { name: /delete account/i }));

    const confirmButton = screen.getByRole("button", { name: /permanently delete/i });
    expect(confirmButton).toBeDisabled();

    await u.type(screen.getByLabelText(/type/i), "delete my account");
    expect(confirmButton).toBeEnabled();
  });

  test("an incorrect confirmation phrase keeps the delete button disabled", async () => {
    const u = userEvent.setup();
    renderShell();

    await u.click(screen.getByRole("button", { name: /delete account/i }));
    await u.type(screen.getByLabelText(/type/i), "delete my accnt");

    expect(screen.getByRole("button", { name: /permanently delete/i })).toBeDisabled();
    expect(apiClient.deleteAccount).not.toHaveBeenCalled();
  });

  test("confirming deletion calls the API and navigates to /signin", async () => {
    vi.mocked(apiClient.deleteAccount).mockResolvedValue({ ok: true, data: undefined });
    const u = userEvent.setup();

    renderShell();
    await u.click(screen.getByRole("button", { name: /delete account/i }));
    await u.type(screen.getByLabelText(/type/i), "delete my account");
    await u.click(screen.getByRole("button", { name: /permanently delete/i }));

    expect(apiClient.deleteAccount).toHaveBeenCalled();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/signin"));
  });

  test("cancel returns to the normal view without deleting", async () => {
    const u = userEvent.setup();
    renderShell();

    await u.click(screen.getByRole("button", { name: /delete account/i }));
    await u.click(screen.getByRole("button", { name: /cancel/i }));

    // The confirmation sheet plays its exit spring before unmounting.
    await waitFor(() => expect(screen.queryByLabelText(/type/i)).not.toBeInTheDocument());
    expect(apiClient.deleteAccount).not.toHaveBeenCalled();
  });

  test("successful sign-out purges local data", async () => {
    vi.mocked(apiClient.signOut).mockResolvedValue({ ok: true, data: undefined });
    const u = userEvent.setup();

    renderShell();
    await u.click(screen.getByRole("button", { name: /^sign out$/i }));

    await waitFor(() => expect(purgeLocalData).toHaveBeenCalledTimes(1));
  });

  test("successful sign-out-everywhere purges local data", async () => {
    vi.mocked(apiClient.signOutAll).mockResolvedValue({ ok: true, data: undefined });
    const u = userEvent.setup();

    renderShell();
    await u.click(screen.getByRole("button", { name: /sign out everywhere/i }));

    await waitFor(() => expect(purgeLocalData).toHaveBeenCalledTimes(1));
  });

  test("successful account deletion purges local data", async () => {
    vi.mocked(apiClient.deleteAccount).mockResolvedValue({ ok: true, data: undefined });
    const u = userEvent.setup();

    renderShell();
    await u.click(screen.getByRole("button", { name: /delete account/i }));
    await u.type(screen.getByLabelText(/type/i), "delete my account");
    await u.click(screen.getByRole("button", { name: /permanently delete/i }));

    await waitFor(() => expect(purgeLocalData).toHaveBeenCalledTimes(1));
  });

  test("failed sign-out does not purge local data", async () => {
    vi.mocked(apiClient.signOut).mockResolvedValue({
      ok: false,
      code: "INTERNAL",
      message: "Something went wrong. Try again.",
    });
    const u = userEvent.setup();

    renderShell();
    await u.click(screen.getByRole("button", { name: /^sign out$/i }));

    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(purgeLocalData).not.toHaveBeenCalled();
  });

  test("renders the settings sections", () => {
    renderShell();

    for (const heading of ["Profile", "Sign-in methods", "Sessions", "App"]) {
      expect(screen.getByRole("heading", { name: new RegExp(`^${heading}$`, "i") })).toBeInTheDocument();
    }
  });

  test("always lists magic-link email; Google only when linked", () => {
    const { unmount } = renderShell();
    expect(screen.getByText(/email — magic link/i)).toBeInTheDocument();
    expect(screen.queryByText(/google — connected/i)).not.toBeInTheDocument();
    unmount();

    renderShell({ authMethods: ["EMAIL", "GOOGLE"] });
    expect(screen.getByText(/google — connected/i)).toBeInTheDocument();
  });

  test("edits the display name inline via PATCH /v1/me", async () => {
    vi.mocked(apiClient.updateProfile).mockResolvedValue({
      ok: true,
      data: {
        user: { ...user, displayName: "New Name", authMethods: ["EMAIL"] },
      },
    });
    const u = userEvent.setup();

    renderShell();
    await u.click(screen.getByRole("button", { name: /^edit$/i }));

    const input = screen.getByLabelText(/display name/i);
    await u.clear(input);
    await u.type(input, "New Name");
    await u.click(screen.getByRole("button", { name: /^save$/i }));

    expect(apiClient.updateProfile).toHaveBeenCalledWith("New Name");
    await waitFor(() => expect(screen.getByText("New Name")).toBeInTheDocument());
    // The edit sheet plays its exit spring before unmounting.
    await waitFor(() => expect(screen.queryByLabelText(/display name/i)).not.toBeInTheDocument());
  });

  test("a failed profile save shows the inline error", async () => {
    vi.mocked(apiClient.updateProfile).mockResolvedValue({
      ok: false,
      code: "VALIDATION",
      message: "Invalid profile payload.",
    });
    const u = userEvent.setup();

    renderShell();
    await u.click(screen.getByRole("button", { name: /^edit$/i }));
    await u.type(screen.getByLabelText(/display name/i), "!");
    await u.click(screen.getByRole("button", { name: /^save$/i }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/invalid profile/i));
  });

  test("shows the app version", () => {
    renderShell();
    expect(screen.getByText(/version test-ver/i)).toBeInTheDocument();
  });
});

describe("accessibility", () => {
  test("has no axe violations", async () => {
    const { container } = renderShell();
    await expectNoAxeViolations(container);
  });
});
