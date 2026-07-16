import type { Metadata, Viewport } from "next";
import { Caveat, Instrument_Serif, Space_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

// Three voices (restyle spec §2.2): Instrument Serif display, Space Mono
// archive labels, Caveat handwritten asides. Self-hosted at build via
// next/font — zero runtime font requests. Body text stays system sans
// (--font-sans).
const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument-serif",
});

const spaceMono = Space_Mono({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-space-mono",
});

const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
});

export const metadata: Metadata = {
  title: "Digital Wardrobe",
  description: "Your wardrobe in your pocket.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#f6f2e9",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`h-full antialiased ${instrumentSerif.variable} ${spaceMono.variable} ${caveat.variable}`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
