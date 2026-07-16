// Client-side image preparation before a signed Cloudinary upload (spec §1.5
// step 2, F10). Three jobs:
//  1. Hard ≤10MB guard that rejects BEFORE any decode or network work, with a
//     clear message (the 12MB-rejection acceptance criterion).
//  2. EXIF-corrected downscale to ≤2048px long edge via createImageBitmap +
//     canvas, so we never ship a 48MP original over the wire.
//  3. Decode-failure is a SOFT passthrough of the original bytes, never a
//     thrown error — most non-Safari browsers cannot canvas-decode HEIC, and
//     Cloudinary transcodes HEIC server-side (f_auto never serves it back).

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_LONG_EDGE = 2048;
const ENCODE_TYPE = "image/jpeg";
const ENCODE_QUALITY = 0.9;

export type ImagePrepResult =
  | { ok: true; blob: Blob; downscaled: boolean }
  | { ok: false; reason: "too_large"; message: string };

export async function prepareImageForUpload(file: File): Promise<ImagePrepResult> {
  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      reason: "too_large",
      message: "That image is over 10MB. Please choose a smaller photo.",
    };
  }

  let bitmap: ImageBitmap;
  try {
    // `imageOrientation: "from-image"` bakes EXIF rotation into the bitmap so
    // the drawn canvas is upright without needing a separate EXIF parser.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    // HEIC (or any) decode failure → upload the original bytes untouched (F10).
    return { ok: true, blob: file, downscaled: false };
  }

  try {
    const longEdge = Math.max(bitmap.width, bitmap.height);
    const scale = longEdge > MAX_LONG_EDGE ? MAX_LONG_EDGE / longEdge : 1;
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { ok: true, blob: file, downscaled: false };
    }
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), ENCODE_TYPE, ENCODE_QUALITY);
    });

    if (!blob) {
      // Encoding failed for some reason — fall back to the original bytes.
      return { ok: true, blob: file, downscaled: false };
    }

    return { ok: true, blob, downscaled: scale < 1 };
  } finally {
    bitmap.close();
  }
}
