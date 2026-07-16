import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";

const API_URL = process.env.API_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_URL}/:path*`,
      },
    ];
  },
  images: {
    // Wardrobe images are delivered straight from Cloudinary via a custom
    // loader (lib/cloudinary-loader.ts) that builds f_auto,q_auto,w_<width>
    // URLs, so we bypass Next's built-in Image Optimization API entirely.
    loader: "custom",
    loaderFile: "./lib/cloudinary-loader.ts",
  },
};

const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
});

export default withSerwist(nextConfig);
