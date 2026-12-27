import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "next-busier-hour",
  title: "Next Busier Hour",
  kind: "classic",
  difficulty: "medium",
  topics: ["stacks", "arrays"],
  intro:
    "A capacity dashboard shows the load for every hour. Next to each hour it should say how long the current servers will do: the number of hours until the load is higher than it is now.",
  starter: `def hours_until_busier(load: list[int]) -> list[int]:
    """For each hour, how many hours until a strictly higher load, or 0 if there isn't one."""
    pass
`,
  parts: [
    {
      title: "Fill in the dashboard",
      prompt:
        "Implement hours_until_busier(load). An equal load doesn't count as busier. The last test has 100,000 hours and the load falls almost all the way, so looking ahead from each hour will be too slow.",
      tests: [
        { name: "up and down", code: "assert hours_until_busier([30, 20, 25, 40, 10]) == [3, 1, 1, 0, 0]" },
        { name: "equal isn't busier", code: "assert hours_until_busier([5, 5, 6]) == [2, 1, 0]" },
        { name: "always rising", code: "assert hours_until_busier([1, 2, 3]) == [1, 1, 0]" },
        { name: "always falling", code: "assert hours_until_busier([3, 2, 1]) == [0, 0, 0]" },
        { name: "no hours", code: "assert hours_until_busier([]) == []" },
        { name: "100,000 hours", code: "load = list(range(100000, 0, -1)) + [200000]\nassert hours_until_busier(load) == list(range(100000, -1, -1))" },
      ],
      hints: [
        "When a busy hour arrives, which earlier hours has it just answered?",
        "Keep the hours that are still waiting for an answer on a stack. Their loads never increase from bottom to top.",
        "Think about one new hour and the hour on top of the waiting pile. What does it mean if the new one is busier, and does that settle only the top?",
        "Store positions on the stack rather than loads, since the answer is a distance. Use a while, not an if: one busy hour can settle many waiting ones.",
      ],
    },
  ],
};
