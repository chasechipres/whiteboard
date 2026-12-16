import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "matching-orders",
  title: "Matching Orders",
  kind: "classic",
  difficulty: "easy",
  topics: ["hashing", "arrays"],
  intro:
    "A procurement team has a list of order amounts and a fixed budget. They want two different orders whose amounts add up to exactly the budget.",
  starter: `def matching_orders(amounts: list[int], budget: int) -> list[int]:
    """Return [i, j] with i < j and amounts[i] + amounts[j] == budget.

    If several pairs work, return the one with the smallest j, and among
    those the smallest i. Return [] if no pair works.
    """
    pass
`,
  parts: [
    {
      title: "Find the pair",
      prompt:
        "Implement matching_orders(amounts, budget). Aim for one pass over the list: the last test has 100,000 orders.",
      tests: [
        { name: "simple pair", code: "assert matching_orders([4, 7, 1, 9], 10) == [2, 3]" },
        { name: "same amount twice", code: "assert matching_orders([5, 5], 10) == [0, 1]" },
        { name: "no pair", code: "assert matching_orders([1, 2, 3], 100) == []" },
        { name: "earliest second index wins", code: "assert matching_orders([3, 3, 4, 2, 4], 6) == [0, 1]" },
        { name: "smallest first index on ties", code: "assert matching_orders([2, 2, 4], 6) == [0, 2]" },
        { name: "100,000 orders", code: "assert matching_orders(list(range(100000)), 199997) == [99998, 99999]" },
      ],
      hints: [
        "For each order, what other amount would you need to have seen already?",
        "A dictionary from amount to the first index where you saw it answers 'have I seen budget - x?' in O(1).",
        "Walk j from left to right. Look up budget - amounts[j] in the dictionary; if it's there, return [that index, j]. Otherwise record amounts[j] only if it isn't in the dictionary yet.",
        "Check the order of your steps: look up the needed amount before you store the current one, and don't overwrite an amount that's already stored, or the smallest i is lost.",
      ],
    },
  ],
};
