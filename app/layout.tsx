import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import { BAR_COLOR, THEME_SCRIPT } from "@/lib/theme.ts";
import "./globals.css";

// Self-hosted at build time, so the static demo makes no requests to Google.
const sans = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-text", display: "swap", axes: ["opsz"] });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Whiteboard",
  description: "Interview practice with a coach that teaches instead of solving",
};
export const viewport: Viewport = { themeColor: BAR_COLOR.dark };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The script below can change data-theme before React starts, which isn't a mismatch to warn about.
    <html lang="en" data-theme="dark" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
