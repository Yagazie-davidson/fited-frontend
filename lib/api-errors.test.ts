import { describe, expect, test } from "vitest";
import { googleCallbackErrorMessage } from "./api-errors";

describe("googleCallbackErrorMessage", () => {
  test("returns null when there is no error code", () => {
    expect(googleCallbackErrorMessage(null)).toBeNull();
    expect(googleCallbackErrorMessage(undefined)).toBeNull();
    expect(googleCallbackErrorMessage("")).toBeNull();
  });

  test("maps google_denied to a human message", () => {
    expect(googleCallbackErrorMessage("google_denied")).toBe(
      "You declined access, so we couldn't sign you in with Google.",
    );
  });

  test("maps email_not_verified to a message that points at magic link", () => {
    const message = googleCallbackErrorMessage("email_not_verified");
    expect(message).toMatch(/magic link/i);
  });

  test("maps invalid_state and invalid_request to distinct, human-readable messages", () => {
    const invalidState = googleCallbackErrorMessage("invalid_state");
    const invalidRequest = googleCallbackErrorMessage("invalid_request");
    expect(invalidState).toBeTruthy();
    expect(invalidRequest).toBeTruthy();
    expect(invalidState).not.toBe(invalidRequest);
  });

  test("maps google_verification_failed to a human message", () => {
    expect(googleCallbackErrorMessage("google_verification_failed")).toMatch(/verify/i);
  });

  test("falls back to a generic message for an unrecognized code", () => {
    expect(googleCallbackErrorMessage("something_new_the_api_started_sending")).toBe(
      "Something went wrong signing you in. Try again.",
    );
  });
});
