import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import "./blocks.css";

export const metadata: Metadata = {
  title: {
    default: "BlissPlay Studio — Build. Play. Learn. Create.",
    template: "%s · BlissPlay Studio",
  },
  description:
    "A visual game builder that teaches real HTML, CSS and JavaScript. Drag, drop, create games — then read the code you made.",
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
