import { mkdirSync, writeFileSync } from "node:fs";
const out = new URL("./out/", import.meta.url);
mkdirSync(out, { recursive: true });
const looks = { "1-workbench": "./one.mjs", "2-night-map": "./two.mjs", "3-thread": "./three.mjs" };
for (const [name, file] of Object.entries(looks)) {
  const pages = (await import(file)).default;
  for (const [k, html] of Object.entries(pages)) writeFileSync(new URL(`${name}-${k}.html`, out), html);
  writeFileSync(new URL(`${name}-phones.html`, out), `<!doctype html><body style="margin:0;background:#2b2b31;display:flex;gap:36px;padding:36px">${["phome", "pprac", "pint"].map((k) => `<iframe src="${name}-${k}.html" style="width:393px;height:852px;border:0;border-radius:34px;outline:1px solid rgba(255,255,255,.16)"></iframe>`).join("")}</body>`);
}
