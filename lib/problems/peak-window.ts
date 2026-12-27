import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "peak-window",
  title: "Peak in Every Window",
  kind: "classic",
  difficulty: "hard",
  topics: ["sliding window", "queues"],
  intro:
    "A power company bills each customer by the highest reading in every stretch of a fixed length. Readings arrive as one long list, and the billing job slides along it one reading at a time.",
  starter: `def window_peaks(readings: list[int], size: int) -> list[int]:
    """The highest reading in each run of size readings, left to right."""
    pass
`,
  parts: [
    {
      title: "Slide the window",
      prompt:
        "Implement window_peaks(readings, size). size is at least 1. If there are fewer readings than size, return []. The last test has 200,000 readings and a window of 50,000, so looking through each window will be too slow.",
      tests: [
        { name: "windows of three", code: "assert window_peaks([4, 2, 7, 1, 3, 3], 3) == [7, 7, 7, 3]" },
        { name: "peak leaves the window", code: "assert window_peaks([9, 1, 2, 1], 2) == [9, 2, 2]" },
        { name: "size one", code: "assert window_peaks([3, 1, 2], 1) == [3, 1, 2]" },
        { name: "one full window", code: "assert window_peaks([3, 1, 2], 3) == [3]" },
        { name: "too few readings", code: "assert window_peaks([3, 1], 3) == []\nassert window_peaks([], 1) == []" },
        { name: "equal peaks", code: "assert window_peaks([5, 5, 1, 0], 2) == [5, 5, 1]" },
        { name: "negative readings", code: "assert window_peaks([-3, -1, -2], 2) == [-1, -1]" },
        { name: "200,000 readings", code: "assert window_peaks(list(range(200000, 0, -1)), 50000) == list(range(200000, 49999, -1))" },
      ],
      hints: [
        "Once a higher reading arrives, can the lower ones before it ever be a window's peak again?",
        "Keep only the readings that could still be a peak, in a double-ended queue. They'll be in falling order, with the current peak at the front.",
        "Think about one new reading arriving. Which readings at the back of the line can never matter again, and why?",
        "Keep positions, not values, so you can tell when the front has slid out of the window. Drop it before you read the peak, and only start reporting once the first window is full.",
      ],
    },
  ],
};
