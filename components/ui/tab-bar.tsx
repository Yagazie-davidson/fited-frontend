"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";

// Persistent bottom navigation (M6 spec §4). Text-only, archive-minimal:
// three uppercase labels (Google Sans, not mono — DECISIONS.md #99), no
// icons — labels ARE the design. An installed PWA has no browser chrome,
// so this is the only standing nav.
//
// Floats as an inset "glass" capsule, lifted clear of the home indicator,
// rather than a flush full-width bar (owner direction 2026-07-21) — see the
// `.dw-glass` comment in globals.css for why this surface (and the sticky
// wardrobe header) departs from the sharp-corner archive-minimal default.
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
  const shouldReduceMotion = useReducedMotion();
  if (!isTabBarRoute(pathname)) return null;

  return (
    // Outer strip is transparent and pointer-events-none — only the pill
    // itself (and its safe-area gap above the home indicator) should catch
    // taps; the margin either side is empty screen, not chrome.
    <nav
      aria-label="Primary"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+12px)]"
    >
      <div className="dw-glass pointer-events-auto flex w-full max-w-lg items-center gap-1 rounded-full p-1.5 shadow-float">
        {TABS.map((tab) => {
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className="dw-focus relative flex-1 rounded-full px-3 py-3 text-center"
            >
              {active &&
                (shouldReduceMotion ? (
                  <span aria-hidden="true" className="absolute inset-0 rounded-full bg-text-primary" />
                ) : (
                  <motion.span
                    layoutId="tab-bar-active-pill"
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-text-primary"
                    transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                  />
                ))}
              <span
                className={`relative font-sans text-caption font-medium uppercase tracking-wide ${
                  active ? "text-surface-elevated" : "text-text-primary/75"
                }`}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
