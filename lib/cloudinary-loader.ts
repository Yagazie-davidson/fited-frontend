"use client";

// Custom next/image loader (wired via images.loaderFile in next.config.ts).
// `src` is a Cloudinary public id (an item's cutoutPublicId or originalPublicId,
// not an http URL); we build the delivery URL ourselves so every wardrobe image
// gets automatic format (f_auto — HEIC/AVIF/WebP negotiated per browser),
// automatic quality (q_auto), and the exact width next/image requests. Per the
// Next 16 docs a custom loaderFile must be a Client Component default export.

interface CloudinaryLoaderParams {
  src: string;
  width: number;
  quality?: number;
}

export default function cloudinaryLoader({ src, width, quality }: CloudinaryLoaderParams): string {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
  const transforms = ["f_auto", `q_${quality ?? "auto"}`, `w_${width}`].join(",");
  // src is a public id path like `w/<userId>/cut/<id>` — used verbatim after
  // the transformation segment (Cloudinary treats the trailing path as the id).
  return `https://res.cloudinary.com/${cloudName}/image/upload/${transforms}/${src}`;
}
