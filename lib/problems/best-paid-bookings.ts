import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "best-paid-bookings",
  title: "Best-Paid Bookings",
  kind: "classic",
  difficulty: "hard",
  topics: ["dynamic programming", "binary search", "intervals"],
  intro:
    "A studio has one room and a pile of booking requests, each with a fee. Requests overlap, so some have to be turned down. The owner wants the set of bookings that earns the most.",
  starter: `def best_income(requests: list[tuple[int, int, int]]) -> int:
    """Most the studio can earn from bookings that don't overlap."""
    pass
`,
  parts: [
    {
      title: "Choose the bookings",
      prompt:
        "Implement best_income(requests). Each request is (start, end, fee) with start < end and a fee of at least 0, in no particular order. A booking can start at the moment another one ends. The last test has 50,000 requests, so comparing each with all the others will be too slow.",
      tests: [
        { name: "one long or two short", code: "assert best_income([(1, 10, 50), (1, 4, 30), (5, 9, 35)]) == 65" },
        { name: "one big fee wins", code: "assert best_income([(1, 10, 100), (1, 4, 30), (5, 9, 35)]) == 100" },
        { name: "back to back", code: "assert best_income([(3, 5, 10), (1, 3, 10), (5, 6, 10)]) == 30" },
        { name: "skip a good one for two better", code: "assert best_income([(1, 3, 20), (2, 5, 25), (4, 6, 20)]) == 40" },
        { name: "same time, different fees", code: "assert best_income([(1, 2, 5), (1, 2, 9)]) == 9" },
        { name: "no requests", code: "assert best_income([]) == 0" },
        { name: "50,000 requests", code: "assert best_income([(i, i + 100, 7) for i in range(50000)]) == 3500" },
      ],
      hints: [
        "For the booking that ends last, there are only two choices. What does each one leave you to work out?",
        "Sort by end time and build up the best income so far: either skip a booking, or take it and add the best that was possible before it starts.",
        "Look at one booking in end-time order, and assume you know the best income for every earlier end time. Which of those earlier results may you add its fee to?",
        "Finding that earlier result with a scan makes this quadratic. The end times are sorted, so use a binary search, and let an end equal to this start count as free.",
      ],
    },
  ],
};
