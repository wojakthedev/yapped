import type { Metadata, Viewport } from "next";
import { Anton, Bricolage_Grotesque, Space_Mono, Unbounded } from "next/font/google";
import { headers } from "next/headers";
import { publicSiteUrl } from "@/lib/config";
import "./globals.css";

const unbounded = Unbounded({ subsets: ["latin"], weight: ["600", "700", "800", "900"], variable: "--font-unbounded", display: "swap" });
const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton", display: "swap" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const spaceMono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-space-mono", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  return { metadataBase: new URL(await publicSiteUrl()), ...baseMetadata };
}

const baseMetadata: Metadata = {
  title: { default: "Yapped · Your year on X, wrapped", template: "%s · Yapped" },
  description: "Eight story cards about your year on X: your busiest month, your 2 AM posting habit, your top post and your posting personality. Private by design.",
  applicationName: "Yapped",
  openGraph: {
    type: "website",
    title: "Yapped · Your year on X, wrapped",
    description: "Your busiest month, your peak posting hour, your top post and your posting personality, as 8 shareable story cards.",
    siteName: "Yapped",
  },
  twitter: { card: "summary_large_image", title: "Yapped · Your year on X, wrapped", description: "8 story cards about your year on X. Private by design." },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#0d0b14",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading headers makes every page render per request, so the CSP nonce reaches Next's scripts.
  await headers();
  return (
    <html lang="en" className={`${unbounded.variable} ${anton.variable} ${bricolage.variable} ${spaceMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
