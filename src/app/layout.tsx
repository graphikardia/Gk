import type { Metadata, Viewport } from "next";
import { Syne, Newsreader, JetBrains_Mono } from "next/font/google";
import { defaults } from "@/data/content";
import { getContent } from "@/lib/store";
import { SITE_URL } from "@/lib/seo";
import { Analytics } from "@/components/Analytics";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const display = Syne({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--f-display" });
const serif = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], weight: ["300", "400"], variable: "--f-serif" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--f-mono" });

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = getContent("gk", defaults);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: seo.title, template: "%s · GK" },
    description: seo.description,
    keywords: seo.keywords.split(",").map((k) => k.trim()),
    alternates: { canonical: "/" },
    authors: [{ name: "Geetha Gokula P", url: SITE_URL }],
    icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192" }], apple: "/apple-touch-icon.png" },
    openGraph: { type: "profile", url: SITE_URL, siteName: "GK — The Director's Cut", title: seo.title, description: seo.description, locale: "en_IN", firstName: "Geetha Gokula", lastName: "P" },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description },
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    other: { "geo.region": "IN-KA", "geo.placename": "Bengaluru" },
  };
}
export const viewport: Viewport = { themeColor: "#f2ece1" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning className={`${display.variable} ${serif.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
