// Phone-sized pictures of the built demo, part of `npm run screenshots`. Three iPhone 15 pictures for the README go
// to docs/screenshots/mobile/. Every screen at five phone sizes, with a report per phone of anything wider than the
// screen and any tap target under 44px, goes to test-results/mobile-audit/ (uploaded by the screenshots workflow).
// A phone browser widens the page to fit what overflows, so the report compares against the phone's own width,
// not window.innerWidth.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { playToTimesUp } from "./interview.ts";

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

async function seed(page: Page) {
  await page.addInitScript(() => {
    const day = (n: number) => new Date(Date.now() - n * 86400000).toLocaleDateString("en-CA");
    const progress = {
      xp: 236,
      streak: 6,
      lastDay: day(1),
      days: { [day(1)]: 2, [day(2)]: 1, [day(3)]: 3 },
      topics: { hashing: { attempts: 3, hints: 1, solved: 3 }, intervals: { attempts: 1, hints: 3, solved: 1 } },
      problems: { "merge-windows": { partsDone: 1, hintLevels: [3], xpEarned: 8 } },
    };
    if (!localStorage.getItem("whiteboard-progress-v1")) localStorage.setItem("whiteboard-progress-v1", JSON.stringify(progress));
  });
}

async function open(browser: Browser, phone: (typeof phones)[number]) {
  const context = await browser.newContext({
    viewport: { width: phone.width, height: phone.height },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await seed(page);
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
    for (const el of Array.from(document.querySelectorAll("a, button"))) {
      const r = el.getBoundingClientRect();
      if (r.width && r.height && (r.height < 44 || r.width < 44)) small.push(`${label(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    return { screenWidth: vw, pageWidth: document.documentElement.scrollWidth, wide: wide.slice(0, 20), small };
  }, vw);
}

for (const phone of phones) {
  test(`mobile ${phone.name}`, async ({ browser }) => {
    test.setTimeout(150_000);
    const { context, page } = await open(browser, phone);
    const report: Record<string, unknown> = {};
    const shot = async (screen: string, fullPage = false) => {
      await page.screenshot({ path: join(out, `${phone.name}-${screen}.png`), fullPage });
      if (phone.name === forReadme && !fullPage && screen !== "editor" && screen !== "interview") await page.screenshot({ path: join(docs, `${screen}.png`) });
    };

    await page.goto("");
    await expect(page.locator(".replay-card")).toHaveCount(3);
    await shot("home");
    await shot("home-full", true);
    report[`${phone.name} home`] = await measure(page, phone.width);

    await page.goto("practice/work-queue/");
    await expect(page.getByText("Python ready")).toBeVisible({ timeout: 60_000 });
    await shot("problem");
    report[`${phone.name} problem`] = await measure(page, phone.width);
    await page.getByRole("button", { name: /Hint: Nudge/ }).click();
    await expect(page.locator(".bubble")).toHaveCount(1);
    await page.locator(".work-pane").scrollIntoViewIfNeeded();
    await shot("editor");
    await shot("problem-full", true);

    if (phone.name === "iphone-15" || phone.name === "iphone-se-landscape") {
      await page.goto("practice/calm-stretch/?replay=1");
      await expect(page.locator(".bubble")).toHaveCount(2, { timeout: 90_000 });
      await shot("replay");
      await shot("replay-full", true);
      report[`${phone.name} replay`] = await measure(page, phone.width);
    }
    await playToTimesUp(page);
    await page.waitForTimeout(800); // the scroll to the summary
    await shot("interview");
    report[`${phone.name} interview`] = await measure(page, phone.width);
    writeFileSync(join(out, `${phone.name}-report.json`), JSON.stringify(report, null, 2));
    await context.close();
  });
}

// The interview summary on a computer, for comparison. Not in the README.
test("interview summary on desktop", async ({ page }) => {
  await playToTimesUp(page);
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(out, "desktop-interview.png") });
});
