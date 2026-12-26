import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "busy-rack-groups",
  title: "Busy Rack Groups",
  kind: "classic",
  difficulty: "medium",
  topics: ["graphs", "bfs/dfs"],
  intro:
    "A data center floor map marks busy racks with '#' and free racks with '.'. Busy racks that touch up, down, left or right share a power group. Capacity planning needs the number of groups.",
  starter: `def count_busy_groups(rack_map: list[str]) -> int:
    """Count groups of '#' cells connected up, down, left or right."""
    pass
`,
  parts: [
    {
      title: "Count the groups",
      prompt:
        "Implement count_busy_groups(rack_map). Each string is one row; rows are the same length. The last test is a 300 by 300 floor that is all busy.",
      tests: [
        { name: "two groups", code: 'assert count_busy_groups(["##..", "#..#", "...#"]) == 2' },
        { name: "empty map", code: "assert count_busy_groups([]) == 0" },
        { name: "all free", code: 'assert count_busy_groups(["....", "...."]) == 0' },
        { name: "diagonals don't connect", code: 'assert count_busy_groups(["#.", ".#"]) == 2' },
        { name: "one row", code: 'assert count_busy_groups(["#.#.#"]) == 3' },
        { name: "300 x 300 all busy", code: 'assert count_busy_groups(["#" * 300] * 300) == 1' },
      ],
      hints: [
        "When you find a busy rack you haven't counted, what do you need to do with everything it touches?",
        "Each new unvisited '#' starts a group; a BFS or DFS from it marks the whole group as visited.",
        "Start with the inner step: from one busy rack, visit the busy neighbors you haven't marked yet, and theirs, until none are left. Once that works, when should the count go up?",
        "If the big test fails with a RecursionError, your DFS recurses once per rack. Use an explicit queue or stack instead of recursion.",
      ],
    },
  ],
};
