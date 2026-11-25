import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import "./blocks.css";
import A11yBoot from "@/components/site/A11yBoot";
import CommandPalette from "@/components/site/CommandPalette";
import FirstRunTour from "@/components/site/FirstRunTour";
import OfflineBadge from "@/components/site/OfflineBadge";
import PwaBoot from "@/components/site/PwaBoot";

export const metadata: Metadata = {
  title: {
    default: "BlissPlayStudio — Learn. Build. Code. Create.",
    template: "%s · BlissPlayStudio",
  },
  description:
    "A free visual website builder that teaches real HTML, CSS and JavaScript. Drag blocks, read the code, and export a page you can host anywhere.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/logo.svg", apple: "/logo.svg" },
};

export const viewport: Viewport = {
  themeColor: "#7c5cff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <A11yBoot />
        <PwaBoot />
        <OfflineBadge />
        <CommandPalette />
        <FirstRunTour />
        <Script id="theme-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: `
  (function() {
    var t = localStorage.getItem('bliss.theme');
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  })();
` }} />
        {children}
      </body>
    </html>
  );
}
