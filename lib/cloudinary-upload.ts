import type { UploadSignature } from "./wardrobe-types";

// Direct signed upload of the prepared image straight to Cloudinary (not through
// our API — the browser talks to Cloudinary directly using the server-signed
// params). XHR rather than fetch specifically because only XHR exposes upload
// progress events, which the add-item flow surfaces on the optimistic card.

export type UploadResult =
  | { ok: true; publicId: string }
  | { ok: false; message: string };

export interface UploadParams {
  blob: Blob;
  signature: UploadSignature;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

export function uploadToCloudinary({
  blob,
  signature,
  onProgress,
  signal,
}: UploadParams): Promise<UploadResult> {
  return new Promise<UploadResult>((resolve) => {
    const form = new FormData();
    // Exactly the signed params (F4) plus api_key/signature/file. NO public_id —
    // it isn't signed, and Cloudinary generates a random one inside the folder.
    form.set("api_key", signature.apiKey);
    form.set("timestamp", String(signature.timestamp));
    form.set("signature", signature.signature);
    form.set("folder", signature.folder);
    form.set("allowed_formats", signature.allowedFormats);
    form.set("file", blob);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${signature.cloudName}/image/upload`);

    if (onProgress) {
      xhr.upload.onprogress = (event: ProgressEvent) => {
        if (event.lengthComputable && event.total > 0) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const body = JSON.parse(xhr.responseText) as { public_id?: string };
          if (body.public_id) {
            resolve({ ok: true, publicId: body.public_id });
            return;
          }
        } catch {
          // fall through to the generic error below
        }
        resolve({ ok: false, message: "Upload succeeded but the response was unreadable." });
        return;
      }
      resolve({ ok: false, message: "The image upload was rejected. Please try again." });
    };

    xhr.onerror = () => {
      resolve({ ok: false, message: "The image upload failed. Check your connection and try again." });
    };

    xhr.onabort = () => {
      resolve({ ok: false, message: "Upload cancelled." });
    };

    if (signal) {
      if (signal.aborted) {
        xhr.abort();
      } else {
        signal.addEventListener("abort", () => xhr.abort(), { once: true });
      }
    }

    xhr.send(form);
  });
}
