import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "calm-stretch",
  title: "Longest Calm Stretch",
  kind: "classic",
  difficulty: "medium",
  topics: ["sliding window", "hashing"],
  intro:
    "An on-call engineer is reading a stream of alert codes. A calm stretch is a run of consecutive alerts where no code repeats. They want the length of the longest calm stretch.",
  starter: `def longest_calm_stretch(codes: list[str]) -> int:
    """Length of the longest contiguous run with no repeated code."""
    pass
`,
  parts: [
    {
      title: "Measure the stretch",
      prompt:
        "Implement longest_calm_stretch(codes). The last test has 200,000 codes, so checking every run separately will be too slow.",
      tests: [
        { name: "basic", code: 'assert longest_calm_stretch(["a", "b", "a", "c", "d"]) == 4' },
        { name: "empty", code: "assert longest_calm_stretch([]) == 0" },
        { name: "all the same", code: 'assert longest_calm_stretch(["x"] * 5) == 1' },
        { name: "repeat far back", code: 'assert longest_calm_stretch(["a", "b", "c", "b", "a", "d", "e"]) == 5' },
        { name: "200,000 codes", code: "assert longest_calm_stretch([str(i % 1000) for i in range(200000)]) == 1000" },
      ],
      hints: [
        "When you find a repeat, does the whole stretch have to start over from scratch?",
        "This is a sliding window: keep a left edge and remember the last position where each code appeared.",
        "Move right one step at a time. If the code was last seen at or after left, move left to just past that spot. Update the code's last position, then compare right - left + 1 with the best so far.",
        "Make sure left only ever moves forward: a code seen before the current window must not pull left backwards.",
      ],
    },
  ],
};
