import { describe, expect, test } from "vitest";
import { notificationContentFromPush } from "./notification-content";

describe("notificationContentFromPush", () => {
  test("uses provided title, body, and url", () => {
    expect(notificationContentFromPush({ title: "Hi", body: "There", url: "/wardrobe" })).toEqual({
      title: "Hi",
      options: { body: "There", icon: "/icons/icon-192.png", data: { url: "/wardrobe" } },
    });
  });

  test("falls back to defaults when payload is empty", () => {
    expect(notificationContentFromPush({})).toEqual({
      title: "Fited",
      options: { body: "You have a new notification.", icon: "/icons/icon-192.png", data: { url: "/" } },
    });
  });

  test("falls back to defaults when payload is null or non-object", () => {
    for (const raw of [null, undefined, "nope", 42]) {
      expect(notificationContentFromPush(raw)).toEqual({
        title: "Fited",
        options: { body: "You have a new notification.", icon: "/icons/icon-192.png", data: { url: "/" } },
      });
    }
  });

  test("ignores non-string / empty fields", () => {
    expect(notificationContentFromPush({ title: "", body: 5, url: null })).toEqual({
      title: "Fited",
      options: { body: "You have a new notification.", icon: "/icons/icon-192.png", data: { url: "/" } },
    });
  });
});
