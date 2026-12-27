import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "best-exchange",
  title: "Best Exchange Route",
  kind: "classic",
  difficulty: "hard",
  topics: ["graphs", "dynamic programming"],
  intro:
    "A payments team can swap money through a list of partners, each offering one currency for another at a fixed rate. Going through a third currency sometimes pays more than the direct swap.",
  starter: `def best_rate(offers: list[tuple[str, str, float]], start: str, goal: str) -> float:
    """Most goal currency you can get for 1 unit of start, or 0.0 if you can't."""
    pass
`,
  parts: [
    {
      title: "Find the best route",
      prompt:
        "Implement best_rate(offers, start, goal). An offer (a, b, rate) turns 1 unit of a into rate units of b, and only in that direction. You can chain as many offers as you like. No loop of offers ever makes money out of nothing. If start equals goal, return 1.0. Tests round to 4 decimals. The last test has more routes than you could ever try one by one.",
      tests: [
        { name: "direct swap", code: 'assert round(best_rate([("USD", "EUR", 0.9)], "USD", "EUR"), 4) == 0.9' },
        { name: "a detour pays more", code: 'offers = [("USD", "JPY", 140.0), ("USD", "EUR", 0.9), ("EUR", "JPY", 160.0)]\nassert round(best_rate(offers, "USD", "JPY"), 4) == 144.0' },
        { name: "offers work one way", code: 'assert best_rate([("USD", "EUR", 0.9)], "EUR", "USD") == 0.0' },
        { name: "two offers for one pair", code: 'assert round(best_rate([("A", "B", 2.0), ("A", "B", 3.0)], "A", "B"), 4) == 3.0' },
        { name: "longer route is best", code: 'offers = [("A", "C", 1.0), ("A", "B", 1.0), ("B", "C", 1.5), ("C", "D", 1.0), ("B", "D", 1.4)]\nassert round(best_rate(offers, "A", "D"), 4) == 1.5' },
        { name: "loops don't trap you", code: 'offers = [("A", "B", 2.0), ("B", "A", 0.5), ("B", "C", 3.0)]\nassert round(best_rate(offers, "A", "C"), 4) == 6.0' },
        { name: "same currency", code: 'assert best_rate([("A", "B", 2.0)], "A", "A") == 1.0' },
        { name: "unknown currency", code: 'assert best_rate([("A", "B", 2.0)], "A", "Z") == 0.0' },
        { name: "too many routes to list", code: 'offers = []\nfor i in range(60):\n    for side in "xy":\n        offers.append((f"{i}", f"{i}{side}", 1.0 if side == "x" else 1.01))\n        offers.append((f"{i}{side}", f"{i + 1}", 1.0))\nassert round(best_rate(offers, "0", "60"), 4) == round(1.01 ** 60, 4)' },
      ],
      hints: [
        "If you find a better way to get euros halfway through, which of the results you already had might change?",
        "Keep the best amount known for each currency, and improve it by applying offers until nothing gets better. That's the Bellman-Ford idea, with multiplying instead of adding.",
        "Start by writing down what you know before using any offer. Then ask what a single offer can improve, given the best amounts so far.",
        "A plain breadth-first search that visits each currency once is wrong here: a longer route can pay more. Rounding can make a break-even loop look like a tiny gain, so limit how many rounds you do.",
      ],
    },
  ],
};
