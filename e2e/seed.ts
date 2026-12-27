import type { Page } from "@playwright/test";
import type { Theme } from "../lib/theme.ts";

/** A few days of practice, so the streak, topics and list look lived in, and the theme to show them in. */
export async function seed(page: Page, theme: Theme = "dark", problems: Record<string, object> = {}) {
  await page.addInitScript(
    ([theme, more]) => {
      const day = (n: number) => new Date(Date.now() - n * 86400000).toLocaleDateString("en-CA");
      const progress = {
        xp: 236,
        streak: 6,
        lastDay: day(1),
        days: { [day(1)]: 2, [day(2)]: 1, [day(3)]: 3, [day(4)]: 1, [day(5)]: 1, [day(6)]: 1 },
        topics: {
          hashing: { attempts: 3, hints: 1, solved: 3 },
          arrays: { attempts: 1, hints: 0, solved: 1 },
          intervals: { attempts: 1, hints: 3, solved: 1 },
          sorting: { attempts: 1, hints: 3, solved: 1 },
          design: { attempts: 2, hints: 1, solved: 2 },
        },
        problems: {
          "matching-orders": { partsDone: 1, hintLevels: [0], xpEarned: 30 },
          "calm-stretch": { partsDone: 1, hintLevels: [3], xpEarned: 8 },
          "recent-cache": { partsDone: 2, hintLevels: [1, 0, 0], xpEarned: 36 },
          ...more,
        },
      };
      if (!localStorage.getItem("whiteboard-progress-v1")) localStorage.setItem("whiteboard-progress-v1", JSON.stringify(progress));
      if (!localStorage.getItem("whiteboard-theme")) localStorage.setItem("whiteboard-theme", theme);
    },
    [theme, problems] as const,
  );
}

/** An attempt at merging windows that forgets a window can sit inside another. One of its five tests fails. */
export const ALMOST = `def merge_windows(windows: list[tuple[int, int]]) -> list[tuple[int, int]]:
    """Merge overlapping or touching windows; return them sorted by start."""
    merged = []
    for start, end in sorted(windows):
        if merged and start <= merged[-1][1]:
            merged[-1] = (merged[-1][0], end)
        else:
            merged.append((start, end))
    return merged
`;
export const ALMOST_PROGRESS = { "merge-windows": { partsDone: 0, hintLevels: [0], xpEarned: 0, code: ALMOST } };
