import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";
import { withSentryConfig } from "@sentry/nextjs";
import { execSync } from "node:child_process";

const API_URL = process.env.API_URL ?? "http://localhost:4000";

// Build identity (M6): git short sha, overridable via env for deploy
// platforms that build outside a git checkout. Read through
// lib/app-version.ts, never directly.
function buildVersion(): string {
  if (process.env.NEXT_PUBLIC_APP_VERSION) return process.env.NEXT_PUBLIC_APP_VERSION;
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return "dev";
  }
}

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_APP_VERSION: buildVersion() },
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

const composed = withSerwist(nextConfig);

// Sentry source-map upload activates only when the owner supplies
// SENTRY_AUTH_TOKEN (plus SENTRY_ORG/SENTRY_PROJECT); until then the build
// pipeline is untouched (M6 spec §7: ready but inactive).
export default process.env.SENTRY_AUTH_TOKEN
  ? withSentryConfig(composed, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      silent: true,
    })
  : composed;
