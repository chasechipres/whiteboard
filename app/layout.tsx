import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import { Mascot } from "@/components/Mascot.tsx";
import { StatsBar } from "@/components/StatsBar.tsx";
import { DEMO, REPO_URL } from "@/lib/site.ts";
import "./globals.css";

// Self-hosted at build time, so the static demo makes no requests to Google.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Whiteboard",
  description: "Interview practice with a coach that teaches instead of solving",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body>
        <header className="topbar">
          <Link href="/" className="brand">
            <Mascot size={30} />
            <span>Whiteboard</span>
          </Link>
          <StatsBar />
        </header>
        {DEMO && (
          <div className="demo-banner" role="note">
            <strong>Demo</strong>
            <span>
              Hints here are the ones written ahead. Run it locally with Claude Code and the coach reads your code to write
              live hints.
            </span>
            <a href={REPO_URL}>How it works</a>
          </div>
        )}
        {children}
      </body>
    </html>
  );
}
