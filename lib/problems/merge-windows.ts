import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "merge-windows",
  title: "Merge Maintenance Windows",
  kind: "classic",
  difficulty: "medium",
  topics: ["intervals", "sorting"],
  intro:
    "Several teams booked maintenance windows on the same cluster as [start, end] hour pairs. Windows that overlap or touch should be merged into one.",
  starter: `def merge_windows(windows: list[tuple[int, int]]) -> list[tuple[int, int]]:
    """Merge overlapping or touching windows; return them sorted by start."""
    pass
`,
  parts: [
    {
      title: "Merge them",
      prompt:
        "Implement merge_windows(windows). Windows arrive in any order. Touching windows like (1, 3) and (3, 5) merge into (1, 5).",
      tests: [
        { name: "unsorted overlap", code: "assert [tuple(w) for w in merge_windows([(5, 8), (1, 3), (2, 4)])] == [(1, 4), (5, 8)]" },
        { name: "touching", code: "assert [tuple(w) for w in merge_windows([(1, 3), (3, 5)])] == [(1, 5)]" },
        { name: "empty", code: "assert list(merge_windows([])) == []" },
        { name: "one inside another", code: "assert [tuple(w) for w in merge_windows([(1, 10), (2, 3)])] == [(1, 10)]" },
        { name: "chain", code: "assert [tuple(w) for w in merge_windows([(6, 7), (1, 2), (2, 4), (4, 6), (9, 9)])] == [(1, 7), (9, 9)]" },
      ],
      hints: [
        "Would the problem get easier if the windows were in a particular order?",
        "Sort by start time; then each window can only overlap the last merged window.",
        "Sort. Start a result list. For each window, if its start is at or before the last merged end, extend that end to the larger of the two; otherwise append it.",
        "Use max() when extending: a window fully inside the previous one must not shrink its end.",
      ],
    },
  ],
};
