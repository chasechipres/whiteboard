import type { NextConfig } from "next";

const config: NextConfig = {
  // Pyodide's .wasm and stdlib are served as static files from public/pyodide.
  outputFileTracingIncludes: { "/api/hint": ["./solutions/**"] },
};

export default config;
