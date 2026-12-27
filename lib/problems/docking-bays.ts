import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "docking-bays",
  title: "Docking Bays",
  kind: "classic",
  difficulty: "medium",
  topics: ["intervals", "heaps"],
  intro:
    "Trucks book a time to arrive at a depot and a time to leave. Each truck needs a bay to itself while it's there. The depot is being rebuilt, and the planner wants to build as few bays as the schedule allows.",
  starter: `def bays_needed(visits: list[tuple[int, int]]) -> int:
    """Fewest bays so that no truck ever waits."""
    pass
`,
  parts: [
    {
      title: "Size the depot",
      prompt:
        "Implement bays_needed(visits). Each visit is (arrive, leave) with arrive < leave, in no particular order. A bay is free again at the moment its truck leaves, so a truck arriving at 10 can take the bay of one leaving at 10. The last test has 100,000 visits.",
      tests: [
        { name: "two overlap", code: "assert bays_needed([(9, 12), (10, 11), (12, 14)]) == 2" },
        { name: "back to back", code: "assert bays_needed([(9, 10), (10, 11), (11, 12)]) == 1" },
        { name: "all at once", code: "assert bays_needed([(1, 5), (2, 6), (3, 7), (4, 8)]) == 4" },
        { name: "out of order", code: "assert bays_needed([(20, 30), (1, 25), (5, 10)]) == 2" },
        { name: "same visit twice", code: "assert bays_needed([(3, 4), (3, 4)]) == 2" },
        { name: "no trucks", code: "assert bays_needed([]) == 0" },
        { name: "100,000 visits", code: "assert bays_needed([(i, i + 5000) for i in range(100000)]) == 5000" },
      ],
      hints: [
        "When a truck pulls in, what's the one thing you need to know about the trucks already parked?",
        "Handle arrivals in time order and track when the next bay frees up. A min-heap of leaving times gives you that.",
        "Put the visits in order of arrival. For the next truck to arrive, which parked truck should you ask about, and what if it hasn't left yet?",
        "A truck leaving at 10 frees its bay for one arriving at 10, so compare with <=. If you sort arrivals and departures as events, let departures go first on a tie.",
      ],
    },
  ],
};
