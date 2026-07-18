import { afterEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
import * as Sentry from "@sentry/nextjs";
import ErrorPage from "./error";

afterEach(() => {
  delete process.env.NEXT_PUBLIC_SENTRY_DSN;
});

describe("ErrorPage", () => {
  test("renders the 500 register, reports to Sentry when a DSN exists, and retries", async () => {
    process.env.NEXT_PUBLIC_SENTRY_DSN = "https://x@sentry.example/2";
    const error = Object.assign(new Error("boom"), { digest: "d1" });
    const reset = vi.fn();
    const u = userEvent.setup();

    render(<ErrorPage error={error} reset={reset} />);

    expect(screen.getByText("500")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /something broke/i })).toBeInTheDocument();
    // reportError loads the SDK lazily — the capture lands a tick later.
    await vi.waitFor(() => expect(Sentry.captureException).toHaveBeenCalledWith(error));

    await u.click(screen.getByRole("button", { name: /retry/i }));
    expect(reset).toHaveBeenCalledTimes(1);
  });

  test("does not touch Sentry without a DSN", async () => {
    render(<ErrorPage error={new Error("boom")} reset={vi.fn()} />);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });
});
