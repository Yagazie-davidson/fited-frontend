"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Persistent bottom navigation (M6 spec §4). Text-only, archive-minimal:
// three mono uppercase labels over a hairline rule — labels ARE the design,
// no icons. An installed PWA has no browser chrome, so this is the only
// standing navigation.
const TABS = [
  { href: "/wardrobe", label: "Wardrobe" },
  { href: "/outfits", label: "Outfits" },
  { href: "/account", label: "Settings" },
] as const;

const SIGNED_IN_PREFIXES = ["/wardrobe", "/outfits", "/account"] as const;

export function isSignedInRoute(pathname: string): boolean {
  return SIGNED_IN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

// The builder is a focused full-canvas editor (spec §4) — no tab bar there.
export function isTabBarRoute(pathname: string): boolean {
  if (pathname.startsWith("/outfits/builder")) return false;
  return isSignedInRoute(pathname);
}

export function TabBar() {
  const pathname = usePathname();
  if (!isTabBarRoute(pathname)) return null;
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border-hairline bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex max-w-lg">
        {TABS.map((tab) => {
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`dw-focus flex-1 px-2 py-4 text-center font-mono text-caption uppercase tracking-wide ${
                active ? "text-text-primary" : "text-text-primary/60"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
