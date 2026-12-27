import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
mkdirSync("docs/screenshots/looks", { recursive: true });
const b = await chromium.launch();
for (const l of ["1-workbench", "2-night-map", "3-thread"]) {
  const d = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
  for (const [k, n] of [["home", "home"], ["practice", "practice"], ["interview", "interview"]]) {
    await d.goto(`file://${process.cwd()}/mock/out/${l}-${k}.html`, { waitUntil: "networkidle" });
    await d.evaluate(() => document.fonts.ready);
    const wide = await d.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest(".code,svg")).map((e) => e.outerHTML.slice(0, 90)));
    if (wide.length) console.log("WIDE", l, k, wide.slice(0, 5));
    await d.screenshot({ path: `docs/screenshots/looks/${l}-${n}.png` });
  }
  const p = await b.newPage({ viewport: { width: 393 * 3 + 36 * 4, height: 852 + 72 }, deviceScaleFactor: 1.5 });
  await p.goto(`file://${process.cwd()}/mock/out/${l}-phones.html`, { waitUntil: "networkidle" });
  await p.waitForTimeout(500);
  await p.screenshot({ path: `docs/screenshots/looks/${l}-phones.png` });
}
await b.close();
