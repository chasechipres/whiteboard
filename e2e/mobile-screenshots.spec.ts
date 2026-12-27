// Phone-sized pictures of the built demo, part of `npm run screenshots`. The README's iPhone 15 pictures go
// to docs/screenshots/mobile/. Every screen at five phone sizes, with a report per phone of anything wider than the
// screen and any tap target under 44px, goes to test-results/mobile-audit/ (uploaded by the screenshots workflow).
// A phone browser widens the page to fit what overflows, so the report compares against the phone's own width,
// not window.innerWidth.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, expect, type Browser, type Page } from "@playwright/test";
import type { Theme } from "../lib/theme.ts";
import { playToTimesUp, pythonReady, showPanel } from "./interview.ts";
import { ALMOST_PROGRESS, seed } from "./seed.ts";

const docs = join(import.meta.dirname, "..", "docs", "screenshots", "mobile");
const out = join(import.meta.dirname, "..", "test-results", "mobile-audit");
mkdirSync(docs, { recursive: true });
mkdirSync(out, { recursive: true });
const forReadme = "iphone-15";

const phones = [
  { name: "iphone-se", width: 375, height: 667 },
  { name: "iphone-15", width: 393, height: 852 },
  { name: "android-small", width: 360, height: 780 },
  { name: "iphone-se-landscape", width: 667, height: 375 },
  { name: "iphone-15-landscape", width: 852, height: 393 },
];

async function open(browser: Browser, phone: (typeof phones)[number], theme: Theme) {
  const context = await browser.newContext({
    viewport: { width: phone.width, height: phone.height },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await seed(page, theme, ALMOST_PROGRESS);
  return { context, page };
}

/** What sticks out past the screen's right edge, and visible tap targets smaller than 44px. */
async function measure(page: Page, vw: number) {
  return page.evaluate((vw) => {
    const label = (el: Element) =>
      `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : ""} "${(el.textContent ?? "").trim().slice(0, 30)}"`;
    const wide: string[] = [];
    for (const el of Array.from(document.querySelectorAll("body *"))) {
      const r = el.getBoundingClientRect();
      if (r.width && r.right > vw + 1 && !el.closest(".monaco-editor")) wide.push(`${label(el)} right=${Math.round(r.right)}`);
    }
    const small: string[] = [];
    for (const el of Array.from(document.querySelectorAll("a, button, input, select"))) {
      // A problem's link covers its whole row.
      const r = (el.closest(".problem .name")?.closest(".problem") ?? el).getBoundingClientRect();
      if (r.width && r.height && (r.height < 44 || r.width < 44)) small.push(`${label(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    return { screenWidth: vw, pageWidth: document.documentElement.scrollWidth, wide: wide.slice(0, 20), small };
  }, vw);
}

/** Only the README's phone is pictured in the light theme too: the layout is the same in both. */
const runs = [...phones.map((phone) => ({ phone, theme: "dark" as Theme })), { phone: phones[1], theme: "light" as Theme }];

for (const { phone, theme } of runs) {
  const label = theme === "dark" ? phone.name : `${phone.name}-light`;
  test(`mobile ${label}`, async ({ browser }) => {
    test.setTimeout(150_000);
    const { context, page } = await open(browser, phone, theme);
    const report: Record<string, unknown> = {};
    const shot = async (screen: string, inReadme = false) => {
      await page.waitForTimeout(300);
      report[screen] = await measure(page, phone.width);
      await page.screenshot({ path: screen.startsWith("replay") ? join(docs, "..", "looks", `${label}-${screen}.png`) : join(out, `${label}-${screen}.png`) });
      if (inReadme && phone.name === forReadme) await page.screenshot({ path: join(docs, theme === "dark" ? `${screen}.png` : `${screen}-light.png`) });
    };

    await page.goto("");
    await expect(page.locator(".problem").first()).toBeVisible();
    await shot("home", theme === "dark");
    await page.screenshot({ path: join(out, `${label}-home-full.png`), fullPage: true });

    await page.goto("practice/merge-windows/");
    await pythonReady(page);
    await shot("problem");
    await showPanel(page, "Code");
    await page.getByRole("button", { name: /Run tests/ }).click();
    await expect(page.locator(".result.fail").first()).toBeVisible();
    await shot("code", true);
    await showPanel(page, "Tests");
    await shot("tests");
    await page.getByRole("button", { name: "Your input" }).click();
    await page.getByRole("button", { name: /Run input/ }).click();
    await expect(page.locator(".own-input dd")).toHaveCount(1);
    await shot("your-input");
    await showPanel(page, "Coach");
    await page.getByRole("button", { name: /Nudge hint/ }).click();
    await expect(page.locator(".bubble")).toHaveCount(1);
    await shot("coach", theme === "dark");

    await page.goto("practice/merge-windows/?replay=1");
    await page.getByRole("button", { name: "Pause" }).click();
    await page.getByRole("slider").press("End");
    await expect(page.getByRole("button", { name: "Tests 5/5" })).toBeVisible();
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Previous step" }).click();
    await shot("replay-hint");
    await page.getByRole("button", { name: "Previous step" }).click();
    await shot("replay-code");

    await playToTimesUp(page);
    await shot("interview", theme === "dark");
    writeFileSync(join(out, `${label}-report.json`), JSON.stringify(report, null, 2));
    await context.close();
  });
}
