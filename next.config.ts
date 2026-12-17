import type { NextConfig } from "next";

// `npm run build:demo` sets STATIC_EXPORT=1: a static site with no server, for GitHub Pages or any static host.
// The hint API routes are .ts files and pages are .tsx, so limiting pageExtensions to tsx leaves the routes out.
const demo = process.env.STATIC_EXPORT === "1";
const basePath = demo ? (process.env.BASE_PATH ?? "") : "";

const config: NextConfig = demo
  ? {
      output: "export",
      basePath,
      trailingSlash: true,
      pageExtensions: ["tsx"],
      env: { NEXT_PUBLIC_DEMO: "1", NEXT_PUBLIC_BASE_PATH: basePath },
    }
  : {
      // Pyodide's .wasm and stdlib are served as static files from public/pyodide.
      outputFileTracingIncludes: { "/api/hint": ["./solutions/**"] },
    };

export default config;
