// Build-time switches for the static demo. `npm run build:demo` sets these; a normal build leaves them empty.

/** True in the static demo build, which has no server: hints come from the written ladder. */
export const DEMO = process.env.NEXT_PUBLIC_DEMO === "1";

/** Path the site is served under, like "/whiteboard" on GitHub Pages. Empty when served from the root. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Prefixes a public file's path with the base path. next/link adds it on its own; fetch and Worker don't. */
export const withBase = (path: string) => `${BASE_PATH}${path}`;

export const REPO_URL = "https://github.com/chasechipres/whiteboard";
