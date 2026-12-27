import type { Metadata } from "next";
import Link from "next/link";
import { Mascot } from "@/components/Mascot.tsx";
import { ThemeToggle } from "@/components/ThemeToggle.tsx";

export const metadata: Metadata = { title: "Page not found | Whiteboard" };

/** Any address that isn't a page. The static demo's host serves this one too, as 404.html. */
export default function NotFound() {
  return (
    <div className="missing">
      <header className="side-head">
        <Link href="/" className="brand"><Mascot size={30} />Whiteboard</Link>
        <ThemeToggle />
      </header>
      <main>
        <Mascot size={64} />
        <h1>There's no page here</h1>
        <p className="muted">The link may be mistyped, or the problem may have moved. Your progress is still saved.</p>
        <Link href="/" className="btn primary large">See all problems</Link>
      </main>
    </div>
  );
}
