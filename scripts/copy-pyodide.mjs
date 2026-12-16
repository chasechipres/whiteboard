// Copies the Pyodide runtime into public/pyodide so Python runs in the
// browser with no CDN and no server.
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const src = dirname(require.resolve("pyodide/package.json"));
const dest = join(process.cwd(), "public", "pyodide");
if (!existsSync(dest)) mkdirSync(dest, { recursive: true });
for (const f of [
  "pyodide.js",
  "pyodide.mjs",
  "pyodide.asm.js",
  "pyodide.asm.wasm",
  "python_stdlib.zip",
  "pyodide-lock.json",
]) {
  if (existsSync(join(src, f))) cpSync(join(src, f), join(dest, f));
}
console.log("Pyodide copied to public/pyodide");
