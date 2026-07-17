import { describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SignInForm } from "./signin-form";
import * as apiClient from "@/lib/api-client";
import { expectNoAxeViolations } from "@/lib/test/axe";

vi.mock("@/lib/api-client", () => ({
  requestMagicLink: vi.fn(),
}));

describe("SignInForm", () => {
  test("renders an email field and a real link (not a button) to continue with Google", () => {
    render(<SignInForm googleHref="http://localhost:4000/v1/auth/google" initialErrorMessage={null} />);

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    const googleLink = screen.getByRole("link", { name: /continue with google/i });
    expect(googleLink).toHaveAttribute("href", "http://localhost:4000/v1/auth/google");
  });

  test("shows an initial error message (e.g. from a failed Google callback) when provided", () => {
    render(
      <SignInForm
        googleHref="http://localhost:4000/v1/auth/google"
        initialErrorMessage="You declined access, so we couldn't sign you in with Google."
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(/declined access/i);
  });

  test("requests a magic link and shows the check-your-email state with a mailbox deep link", async () => {
    vi.mocked(apiClient.requestMagicLink).mockResolvedValue({ ok: true, data: undefined });
    const user = userEvent.setup();

    render(<SignInForm googleHref="http://localhost:4000/v1/auth/google" initialErrorMessage={null} />);

    await user.type(screen.getByLabelText(/email/i), "person@gmail.com");
    await user.click(screen.getByRole("button", { name: /continue with email/i }));

    expect(apiClient.requestMagicLink).toHaveBeenCalledWith("person@gmail.com");
    await waitFor(() => expect(screen.getByText(/check your email/i)).toBeInTheDocument());
    expect(screen.getByRole("link", { name: /open mail/i })).toHaveAttribute(
      "href",
      "https://mail.google.com/mail/u/0/#inbox",
    );
  });

  test("shows the check-your-email state without a mailbox link for an undeliverable provider", async () => {
    vi.mocked(apiClient.requestMagicLink).mockResolvedValue({ ok: true, data: undefined });
    const user = userEvent.setup();

    render(<SignInForm googleHref="http://localhost:4000/v1/auth/google" initialErrorMessage={null} />);

    await user.type(screen.getByLabelText(/email/i), "person@my-custom-domain.com");
    await user.click(screen.getByRole("button", { name: /continue with email/i }));

    await waitFor(() => expect(screen.getByText(/check your email/i)).toBeInTheDocument());
    expect(screen.queryByRole("link", { name: /open mail/i })).not.toBeInTheDocument();
  });

  test("shows the API's error message when the magic-link request fails", async () => {
    vi.mocked(apiClient.requestMagicLink).mockResolvedValue({
      ok: false,
      code: "RATE_LIMITED",
      message: "Too many verification attempts. Request a new link and try again.",
    });
    const user = userEvent.setup();

    render(<SignInForm googleHref="http://localhost:4000/v1/auth/google" initialErrorMessage={null} />);

    await user.type(screen.getByLabelText(/email/i), "person@gmail.com");
    await user.click(screen.getByRole("button", { name: /continue with email/i }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/too many verification attempts/i),
    );
  });

  test("disables the submit button while the request is in flight", async () => {
    let resolveRequest: (value: { ok: true; data: undefined }) => void = () => {};
    vi.mocked(apiClient.requestMagicLink).mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );
    const user = userEvent.setup();

    render(<SignInForm googleHref="http://localhost:4000/v1/auth/google" initialErrorMessage={null} />);

    await user.type(screen.getByLabelText(/email/i), "person@gmail.com");
    await user.click(screen.getByRole("button", { name: /continue with email/i }));

    expect(screen.getByRole("button", { name: /sending/i })).toBeDisabled();
    resolveRequest({ ok: true, data: undefined });
  });
});

describe("accessibility", () => {
  test("has no axe violations", async () => {
    const { container } = render(
      <SignInForm googleHref="http://localhost:4000/v1/auth/google" initialErrorMessage={null} />,
    );
    await expectNoAxeViolations(container);
  });
});
