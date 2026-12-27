import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "live-median",
  title: "Live Median Latency",
  kind: "classic",
  difficulty: "hard",
  topics: ["heaps", "design"],
  intro:
    "One slow request can drag an average anywhere, so a status page shows the median response time instead. It has to stay right after every single request.",
  starter: `class LatencyMedian:
    def __init__(self):
        pass

    def add(self, ms: int) -> None:
        """Record one response time."""
        pass

    def median(self):
        """The median so far, or None before the first request."""
        pass
`,
  parts: [
    {
      title: "Keep the middle handy",
      prompt:
        "Implement LatencyMedian. With an odd count, median() is the middle value; with an even count, it's the average of the two middle values. Aim for O(log n) per add and O(1) per median: the last test reads the median after each of 60,000 requests.",
      tests: [
        { name: "odd and even counts", code: "m = LatencyMedian()\nm.add(30)\nassert m.median() == 30\nm.add(10)\nassert m.median() == 20\nm.add(20)\nassert m.median() == 20" },
        { name: "before the first request", code: "assert LatencyMedian().median() == None" },
        { name: "one very slow request", code: "m = LatencyMedian()\nfor ms in [12, 11, 90000, 13, 10]:\n    m.add(ms)\nassert m.median() == 12" },
        { name: "average that isn't whole", code: "m = LatencyMedian()\nm.add(1)\nm.add(2)\nassert m.median() == 1.5" },
        { name: "falling values", code: "m = LatencyMedian()\nseen = []\nfor ms in [9, 7, 5, 3, 1]:\n    m.add(ms)\n    seen.append(m.median())\nassert seen == [9, 8, 7, 6, 5]" },
        { name: "repeats", code: "m = LatencyMedian()\nfor ms in [4, 4, 4, 1, 9]:\n    m.add(ms)\nassert m.median() == 4" },
        { name: "60,000 requests", code: "m = LatencyMedian()\ntotal = 0\nfor i in range(60000):\n    m.add(i * 7919 % 60000)\n    total += m.median()\nassert m.median() == 29999.5\nassert round(total / 60000) == 29988" },
      ],
      hints: [
        "Which of the values so far decide the median, and do the others need to be in order?",
        "Split the values into a lower and an upper half. You only ever need the top of the lower half and the bottom of the upper half, and heaps give you those.",
        "Decide on a rule for how the two halves may differ in size. Then write add so that a new value lands in the right half and the rule still holds.",
        "Python only has a min-heap, so store the lower half as negative numbers. Every value in the lower half must stay at or below every value in the upper half, even while you rebalance.",
      ],
    },
  ],
};
