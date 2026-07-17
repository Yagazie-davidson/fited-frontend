import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppChrome } from "./app-chrome";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Digital Wardrobe",
  description: "Your wardrobe in your pocket.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Wardrobe", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#f4f4f2",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <Providers>
          {children}
          <AppChrome />
        </Providers>
      </body>
    </html>
  );
}
