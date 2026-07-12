import { describe, expect, test } from "vitest";
import { deriveMailboxUrl } from "./mailbox";

describe("deriveMailboxUrl", () => {
  test("derives Gmail's inbox URL", () => {
    expect(deriveMailboxUrl("person@gmail.com")).toBe("https://mail.google.com/mail/u/0/#inbox");
  });

  test("is case-insensitive on the domain", () => {
    expect(deriveMailboxUrl("Person@GMAIL.com")).toBe("https://mail.google.com/mail/u/0/#inbox");
  });

  test("derives Outlook/Hotmail/Live's inbox URL", () => {
    expect(deriveMailboxUrl("person@outlook.com")).toBe("https://outlook.live.com/mail/0/inbox");
    expect(deriveMailboxUrl("person@hotmail.com")).toBe("https://outlook.live.com/mail/0/inbox");
  });

  test("derives iCloud's inbox URL", () => {
    expect(deriveMailboxUrl("person@icloud.com")).toBe("https://www.icloud.com/mail");
  });

  test("derives Yahoo's inbox URL", () => {
    expect(deriveMailboxUrl("person@yahoo.com")).toBe("https://mail.yahoo.com/");
  });

  test("returns null for a provider with no known webmail URL", () => {
    expect(deriveMailboxUrl("person@some-company-with-google-workspace.com")).toBeNull();
  });

  test("returns null for a malformed email with no domain", () => {
    expect(deriveMailboxUrl("not-an-email")).toBeNull();
    expect(deriveMailboxUrl("")).toBeNull();
  });
});
