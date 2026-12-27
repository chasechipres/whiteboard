import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "bypass-gains",
  title: "Bypass One Stage",
  kind: "classic",
  difficulty: "medium",
  topics: ["prefix sums", "arrays"],
  intro:
    "A signal passes through a chain of amplifier stages, and each stage multiplies it by its gain. Technicians test a rig by bypassing one stage at a time and checking the total gain of the rest.",
  starter: `def bypass_gains(gains: list[int]) -> list[int]:
    """For each stage, the product of every other stage's gain."""
    pass
`,
  parts: [
    {
      title: "Total without each stage",
      prompt:
        "Implement bypass_gains(gains). Don't use division: a muted stage has a gain of 0. The result for a single stage is [1], since nothing is left to multiply. The last test has 100,000 stages, so multiplying the rest again for each stage will be too slow.",
      tests: [
        { name: "three stages", code: "assert bypass_gains([2, 3, 5]) == [15, 10, 6]" },
        { name: "one muted stage", code: "assert bypass_gains([4, 0, 2]) == [0, 8, 0]" },
        { name: "two muted stages", code: "assert bypass_gains([0, 3, 0]) == [0, 0, 0]" },
        { name: "inverting stages", code: "assert bypass_gains([-1, 2, -3]) == [-6, 3, -2]" },
        { name: "one stage", code: "assert bypass_gains([7]) == [1]" },
        { name: "no stages", code: "assert bypass_gains([]) == []" },
        { name: "100,000 stages", code: "assert sum(bypass_gains([1] * 99999 + [2])) == 199999" },
      ],
      hints: [
        "For the stage in the middle, which two groups of stages make up 'everything else'?",
        "Everything else is all the stages before it times all the stages after it. Running products from each end give you both.",
        "Start with one direction: for each stage, work out the product of only the stages before it. How would you get the other half the same way?",
        "Record the running product before you multiply in the current stage. If you do it after, the stage you meant to bypass is counted.",
      ],
    },
  ],
};
