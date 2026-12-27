import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "longest-cable-run",
  title: "Longest Cable Run",
  kind: "classic",
  difficulty: "medium",
  topics: ["trees", "graphs"],
  intro:
    "A campus network links its buildings with fiber so that there is exactly one route between any two of them. Signal quality drops with every link crossed, so the network team wants to know the worst case.",
  starter: `def longest_run(links: list[tuple[str, str]]) -> int:
    """Most links crossed on the route between any two buildings."""
    pass
`,
  parts: [
    {
      title: "Find the worst route",
      prompt:
        "Implement longest_run(links). Each pair is a two-way link between buildings, and together the links form one tree: every building is reachable and there are no loops. With no links, return 0. The last test is a chain of 50,000 links, so measuring from every building will be too slow.",
      tests: [
        { name: "a short chain", code: 'assert longest_run([("lab", "gym"), ("gym", "cafe")]) == 2' },
        { name: "a star", code: 'assert longest_run([("hub", "a"), ("hub", "b"), ("hub", "c")]) == 2' },
        { name: "the first building is mid-route", code: 'assert longest_run([("m", "a"), ("a", "b"), ("m", "c"), ("c", "d"), ("d", "e")]) == 5' },
        { name: "worst route skips the first building", code: 'assert longest_run([("root", "x"), ("x", "a"), ("a", "b"), ("b", "c"), ("x", "d"), ("d", "e"), ("e", "f")]) == 6' },
        { name: "no links", code: "assert longest_run([]) == 0" },
        { name: "50,000 links", code: "assert longest_run([(str(i), str(i + 1)) for i in range(50000)]) == 50000" },
      ],
      hints: [
        "Pick any building and find the one farthest from it. Could that far one be somewhere in the middle of the worst route?",
        "In a tree, the building farthest from any starting point is always one end of a longest route. A breadth-first search finds the farthest building.",
        "Write one helper first: from a given building, return the farthest building and how many links away it is. How could using it more than once help?",
        "Links go both ways, so record each one from both ends. A recursive walk will hit Python's recursion limit on the long chain; use a queue.",
      ],
    },
  ],
};
