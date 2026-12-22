import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";

const funnelDisplay = localFont({
  src: "../../node_modules/@fontsource-variable/funnel-display/files/funnel-display-latin-wght-normal.woff2",
  weight: "300 800",
  variable: "--font-funnel-display",
});
const funnelSans = localFont({
  src: "../../node_modules/@fontsource-variable/funnel-sans/files/funnel-sans-latin-wght-normal.woff2",
  weight: "300 800",
  variable: "--font-funnel-sans",
});
const geistMono = localFont({
  src: "../../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-geist-mono",
});

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
// Vercel sets its own address. For any other host, set NEXT_PUBLIC_SITE_URL when building.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.NEXT_PUBLIC_SITE_URL ?? (vercel ? `https://${vercel}` : "http://localhost:3000");
const title = "Segment Discovery by Krish Jain";
const description =
  "Plant a mistake, run a data pipeline in your browser, and watch a separate reviewer try to catch it. Made-up records.";
const share = {
  url: `${basePath}/share.png`,
  width: 1200,
  height: 630,
  alt: "It finds who won’t write back, then tries to prove itself wrong. Letters filed in two trays, one white and one blue.",
};

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title,
  description,
  openGraph: { title, description, type: "website", images: [share] },
  twitter: { card: "summary_large_image", title, description, images: [share] },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f5f6" },
    { media: "(prefers-color-scheme: dark)", color: "#101418" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${funnelDisplay.variable} ${funnelSans.variable} ${geistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
