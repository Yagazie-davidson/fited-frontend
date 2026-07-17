import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
import * as Sentry from "@sentry/nextjs";
import ErrorPage from "./error";

describe("ErrorPage", () => {
  test("renders the 500 register, reports to Sentry, and retries", async () => {
    const error = Object.assign(new Error("boom"), { digest: "d1" });
    const reset = vi.fn();
    const u = userEvent.setup();

    render(<ErrorPage error={error} reset={reset} />);

    expect(screen.getByText("500")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /something broke/i })).toBeInTheDocument();
    expect(Sentry.captureException).toHaveBeenCalledWith(error);

    await u.click(screen.getByRole("button", { name: /retry/i }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
