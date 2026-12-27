import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "wrapped-log",
  title: "Wrapped Log",
  kind: "classic",
  difficulty: "medium",
  topics: ["binary search", "arrays"],
  intro:
    "A device keeps its latest log entries in a fixed block of memory. When the block fills up, new entries wrap around and overwrite the oldest, so the sequence numbers climb, drop once, and climb again. A support tool has to find an entry fast.",
  starter: `def find_entry(log: list[int], seq: int) -> int:
    """Index of sequence number seq in the wrapped log, or -1."""
    pass
`,
  parts: [
    {
      title: "Search across the wrap",
      prompt:
        "Implement find_entry(log, seq). All numbers are different. The log rises from left to right except for at most one drop, where it wrapped. Aim for O(log n): the last test looks up 20,000 entries in a log of 300,000.",
      tests: [
        { name: "after the wrap", code: "assert find_entry([40, 50, 60, 10, 20, 30], 20) == 4" },
        { name: "before the wrap", code: "assert find_entry([40, 50, 60, 10, 20, 30], 50) == 1" },
        { name: "not there", code: "assert find_entry([40, 50, 60, 10, 20, 30], 35) == -1" },
        { name: "never wrapped", code: "assert find_entry([1, 2, 3, 4], 4) == 3" },
        { name: "two entries", code: "assert find_entry([9, 3], 3) == 1\nassert find_entry([9, 3], 9) == 0" },
        { name: "empty log", code: "assert find_entry([], 5) == -1" },
        { name: "every position", code: "log = [70, 80, 90, 10, 20, 30, 40]\nassert [find_entry(log, s) for s in log] == [0, 1, 2, 3, 4, 5, 6]" },
        { name: "20,000 lookups in 300,000 entries", code: "log = list(range(200000, 300000)) + list(range(200000))\nassert [find_entry(log, s) for s in range(0, 300000, 15)] == [(s + 100000) % 300000 for s in range(0, 300000, 15)]" },
      ],
      hints: [
        "If you cut the log in the middle, can both halves contain the drop?",
        "It's still a binary search. At least one half is always in plain rising order, and for that half you can tell at once whether seq is inside.",
        "At each step, first work out which half rises without a drop, by comparing the middle entry with one end. What can you then say about where seq is?",
        "Include the end points when you test whether seq is inside the rising half. With two entries left, the middle is also the left end, so that comparison needs <=.",
      ],
    },
  ],
};
