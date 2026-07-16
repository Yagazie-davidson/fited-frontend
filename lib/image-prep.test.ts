import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { MAX_LONG_EDGE, MAX_UPLOAD_BYTES, prepareImageForUpload } from "./image-prep";

// image-prep is the client-side gate before any Cloudinary upload:
//  - hard ≤10MB guard that rejects BEFORE decode/network (12MB criterion),
//  - EXIF-corrected downscale to ≤2048px long edge via createImageBitmap+canvas,
//  - HEIC (or any) decode-failure is a SOFT passthrough of the original bytes,
//    never a thrown error (F10) — Cloudinary transcodes HEIC server-side.

function fileOfSize(bytes: number, type = "image/jpeg", name = "photo.jpg"): File {
  // A real allocation would be wasteful for the 12MB case; fake the size instead.
  const file = new File([new Uint8Array([1, 2, 3])], name, { type });
  Object.defineProperty(file, "size", { value: bytes });
  return file;
}

function fakeBitmap(width: number, height: number) {
  return { width, height, close: vi.fn() };
}

let drawnCanvas: { width: number; height: number } | null;

beforeEach(() => {
  drawnCanvas = null;
  // jsdom has no 2D canvas; stub getContext + toBlob so drawImage/encode work.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage: vi.fn(),
    imageSmoothingQuality: "high",
    imageSmoothingEnabled: true,
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (
    this: HTMLCanvasElement,
    cb: BlobCallback,
    type?: string,
  ) {
    drawnCanvas = { width: this.width, height: this.height };
    cb(new Blob([new Uint8Array(1024)], { type: type ?? "image/jpeg" }));
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("prepareImageForUpload", () => {
  test("rejects a file over 10MB before any decode/network work", async () => {
    const decode = vi.fn();
    vi.stubGlobal("createImageBitmap", decode);

    const result = await prepareImageForUpload(fileOfSize(12 * 1024 * 1024));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("too_large");
      expect(result.message).toMatch(/10\s?MB/i);
    }
    expect(decode).not.toHaveBeenCalled();
  });

  test("accepts a file exactly at the 10MB limit", async () => {
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn().mockResolvedValue(fakeBitmap(1000, 800)),
    );

    const result = await prepareImageForUpload(fileOfSize(MAX_UPLOAD_BYTES));

    expect(result.ok).toBe(true);
  });

  test("downscales a large image so its long edge is 2048px, preserving aspect ratio", async () => {
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn().mockResolvedValue(fakeBitmap(4000, 3000)),
    );

    const result = await prepareImageForUpload(fileOfSize(2 * 1024 * 1024));

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.downscaled).toBe(true);
    expect(drawnCanvas).toEqual({ width: MAX_LONG_EDGE, height: 1536 });
  });

  test("does not upscale an image already within the long-edge limit", async () => {
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn().mockResolvedValue(fakeBitmap(800, 600)),
    );

    const result = await prepareImageForUpload(fileOfSize(500 * 1024));

    expect(result.ok).toBe(true);
    expect(drawnCanvas).toEqual({ width: 800, height: 600 });
    if (result.ok) expect(result.downscaled).toBe(false);
  });

  test("passes createImageBitmap the EXIF-correcting imageOrientation option", async () => {
    const decode = vi.fn().mockResolvedValue(fakeBitmap(1000, 1000));
    vi.stubGlobal("createImageBitmap", decode);

    await prepareImageForUpload(fileOfSize(500 * 1024));

    expect(decode).toHaveBeenCalledWith(
      expect.any(File),
      expect.objectContaining({ imageOrientation: "from-image" }),
    );
  });

  test("passes the ORIGINAL bytes through untouched when decode fails (HEIC on non-Safari)", async () => {
    const original = fileOfSize(3 * 1024 * 1024, "image/heic", "IMG_0001.HEIC");
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn().mockRejectedValue(new DOMException("decode failed")),
    );

    const result = await prepareImageForUpload(original);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.blob).toBe(original);
      expect(result.downscaled).toBe(false);
    }
  });

  test("passes the original through when canvas encoding yields no blob", async () => {
    const original = fileOfSize(1 * 1024 * 1024);
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn().mockResolvedValue(fakeBitmap(1000, 1000)),
    );
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
      (cb: BlobCallback) => cb(null),
    );

    const result = await prepareImageForUpload(original);

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.blob).toBe(original);
  });
});
