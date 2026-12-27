import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "nightly-limit",
  title: "Smallest Nightly Limit",
  kind: "classic",
  difficulty: "hard",
  topics: ["binary search", "greedy"],
  intro:
    "A team is moving an archive to new storage over a number of nights. Files must move in order, each file goes in one night, and the network team wants the lowest nightly limit that still gets everything across in time.",
  starter: `def smallest_limit(sizes: list[int], nights: int) -> int:
    """Lowest nightly limit that moves every file, in order, within the given nights."""
    pass
`,
  parts: [
    {
      title: "Find the limit",
      prompt:
        "Implement smallest_limit(sizes, nights). A night's files must add up to at most the limit. nights is at least 1, and unused nights are fine. With no files, return 0. The last test has 50,000 files.",
      tests: [
        { name: "two nights", code: "assert smallest_limit([4, 2, 6, 3], 2) == 9" },
        { name: "one night takes it all", code: "assert smallest_limit([4, 2, 6, 3], 1) == 15" },
        { name: "more nights than files", code: "assert smallest_limit([4, 2, 6], 10) == 6" },
        { name: "order matters", code: "assert smallest_limit([1, 9, 1, 9], 2) == 10\nassert smallest_limit([9, 9, 1, 1], 2) == 11" },
        { name: "one big file", code: "assert smallest_limit([1, 1, 50, 1], 3) == 50" },
        { name: "no files", code: "assert smallest_limit([], 3) == 0" },
        { name: "50,000 files", code: "assert smallest_limit([1 + i * 7919 % 1000 for i in range(50000)], 100) == 250332" },
      ],
      hints: [
        "If someone handed you a limit, how quickly could you tell whether it's enough?",
        "Checking one limit is easy, and if a limit works then every higher one does too. That means you can binary search on the answer itself.",
        "Write the check first: given a limit, count how many nights it takes when each night moves as many files as fit. What are the lowest and highest limits worth trying?",
        "A limit below the largest file can never work, so start the search there, not at 0 or 1.",
      ],
    },
  ],
};
