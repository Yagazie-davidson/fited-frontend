import { afterEach, describe, expect, test, vi } from "vitest";
import { uploadToCloudinary } from "./cloudinary-upload";
import type { UploadSignature } from "./wardrobe-types";

const signature: UploadSignature = {
  signature: "sig123",
  timestamp: 1700000000,
  folder: "w/u1/orig",
  allowedFormats: "jpg,png,webp,heic",
  apiKey: "key123",
  cloudName: "dw-cloud",
};

// Minimal fake XMLHttpRequest — jsdom has no network. Captures the handlers the
// implementation registers and lets each test drive load/error/progress.
class FakeXHR {
  static last: FakeXHR | null = null;
  upload = { onprogress: null as null | ((e: ProgressEvent) => void) };
  onload: null | (() => void) = null;
  onerror: null | (() => void) = null;
  onabort: null | (() => void) = null;
  status = 0;
  responseText = "";
  openArgs: [string, string] | null = null;
  sent: FormData | null = null;
  aborted = false;

  constructor() {
    FakeXHR.last = this;
  }
  open(method: string, url: string) {
    this.openArgs = [method, url];
  }
  send(body: FormData) {
    this.sent = body;
  }
  abort() {
    this.aborted = true;
    this.onabort?.();
  }
  _progress(loaded: number, total: number) {
    this.upload.onprogress?.({ lengthComputable: true, loaded, total } as ProgressEvent);
  }
  _load(status: number, responseText: string) {
    this.status = status;
    this.responseText = responseText;
    this.onload?.();
  }
  _fail() {
    this.onerror?.();
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  FakeXHR.last = null;
});

function installFakeXHR() {
  vi.stubGlobal("XMLHttpRequest", FakeXHR as unknown as typeof XMLHttpRequest);
}

describe("uploadToCloudinary", () => {
  test("POSTs to the cloud's image/upload endpoint with exactly the signed params and the file", async () => {
    installFakeXHR();
    const blob = new Blob([new Uint8Array(10)], { type: "image/jpeg" });

    const promise = uploadToCloudinary({ blob, signature });
    const xhr = FakeXHR.last!;

    expect(xhr.openArgs).toEqual([
      "POST",
      "https://api.cloudinary.com/v1_1/dw-cloud/image/upload",
    ]);
    const form = xhr.sent!;
    expect(form.get("api_key")).toBe("key123");
    expect(form.get("timestamp")).toBe("1700000000");
    expect(form.get("signature")).toBe("sig123");
    expect(form.get("folder")).toBe("w/u1/orig");
    expect(form.get("allowed_formats")).toBe("jpg,png,webp,heic");
    expect(form.get("file")).toBeInstanceOf(Blob);
    // public_id must NOT be sent — Cloudinary generates it, and it's unsigned.
    expect(form.get("public_id")).toBeNull();

    xhr._load(200, JSON.stringify({ public_id: "w/u1/orig/generated", bytes: 10 }));
    const result = await promise;
    expect(result).toEqual({ ok: true, publicId: "w/u1/orig/generated" });
  });

  test("reports upload progress as a 0–100 percentage", async () => {
    installFakeXHR();
    const onProgress = vi.fn();
    const promise = uploadToCloudinary({
      blob: new Blob([new Uint8Array(4)]),
      signature,
      onProgress,
    });
    const xhr = FakeXHR.last!;

    xhr._progress(50, 200);
    expect(onProgress).toHaveBeenCalledWith(25);

    xhr._load(200, JSON.stringify({ public_id: "p" }));
    await promise;
  });

  test("resolves an error result on a non-2xx status", async () => {
    installFakeXHR();
    const promise = uploadToCloudinary({ blob: new Blob([new Uint8Array(1)]), signature });
    FakeXHR.last!._load(401, JSON.stringify({ error: { message: "bad signature" } }));

    const result = await promise;
    expect(result.ok).toBe(false);
  });

  test("resolves an error result on a network failure rather than rejecting", async () => {
    installFakeXHR();
    const promise = uploadToCloudinary({ blob: new Blob([new Uint8Array(1)]), signature });
    FakeXHR.last!._fail();

    const result = await promise;
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/upload/i);
  });

  test("aborting via the AbortSignal cancels the request", async () => {
    installFakeXHR();
    const controller = new AbortController();
    const promise = uploadToCloudinary({
      blob: new Blob([new Uint8Array(1)]),
      signature,
      signal: controller.signal,
    });
    controller.abort();

    const xhr = FakeXHR.last!;
    expect(xhr.aborted).toBe(true);
    const result = await promise;
    expect(result.ok).toBe(false);
  });
});
