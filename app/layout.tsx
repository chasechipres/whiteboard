import type { Metadata } from "next";
import Link from "next/link";
import { Mascot } from "@/components/Mascot.tsx";
import { StatsBar } from "@/components/StatsBar.tsx";
import "./globals.css";

export const metadata: Metadata = {
  title: "Prep Coach",
  description: "Interview practice with a coach that teaches instead of solving",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">
            <Mascot size={30} />
            <span>Prep Coach</span>
          </Link>
          <StatsBar />
        </header>
        {children}
      </body>
    </html>
  );
}
