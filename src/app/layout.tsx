import type { Metadata, Viewport } from "next";
import { Zilla_Slab, IBM_Plex_Sans, IBM_Plex_Sans_Devanagari, IBM_Plex_Mono } from "next/font/google";
import Link from "next/link";
import { RegisterSW } from "@/components/RegisterSW";
import { MainNav, MainNavStatic, ProfileButton } from "@/components/MainNav";
import { Suspense } from "react";
import "./globals.css";

/* Self-hosted at build time — no runtime CDN request, so the PWA still has
   its typography when the phone is offline or the PC is unreachable. */
const display = Zilla_Slab({ subsets:["latin"], weight:["500","600","700"], variable:"--font-display-src" });
const sans    = IBM_Plex_Sans({ subsets:["latin"], weight:["400","500","600"], variable:"--font-sans-src" });
/* Separate family — Plex Sans has no Devanagari cut, and the dish names are Marathi. */
const deva    = IBM_Plex_Sans_Devanagari({ subsets:["devanagari","latin"], weight:["400","500"], variable:"--font-deva-src" });
const mono    = IBM_Plex_Mono({ subsets:["latin"], weight:["400","500"], variable:"--font-mono-src" });

export const metadata: Metadata = {
  title: "bitecheck",
  description: "Calorie counter for home food — every bite, checked",
  // "default": an opaque status bar with dark text. "black-translucent" drew
  // white clock/battery text over the white header — invisible on an iPhone.
  appleWebApp: { capable: true, title: "bitecheck", statusBarStyle: "default" },
};
export const viewport: Viewport = {
  width: "device-width", initialScale: 1, maximumScale: 1, viewportFit: "cover",
  // Match the header, so Safari's top bar and the app read as one surface.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)",  color: "#161E1D" },
  ],
};



export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${sans.variable} ${deva.variable} ${mono.variable} min-h-dvh antialiased`}>
        <header className="sticky top-0 z-20 border-b border-rule bg-surface/90 pt-[env(safe-area-inset-top)] backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center gap-1 px-4 py-2.5">
            <Link href="/" className="font-display text-lg font-bold tracking-tight text-accent-ink mr-3 shrink-0">
              bitecheck
            </Link>
            {/* Seven destinations don't fit a phone's width — scroll, don't wrap. */}
            <Suspense fallback={<MainNavStatic />}><MainNav /></Suspense>
            <ProfileButton />
          </div>
        </header>
        {/* Room at the bottom for the iPhone home bar, plus the floating bars. */}
        <main className="mx-auto max-w-3xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-5">{children}</main>
        <RegisterSW />
      </body>
    </html>
  );
}
