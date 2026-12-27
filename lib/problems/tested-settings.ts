import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "tested-settings",
  title: "Only Tested Settings",
  kind: "classic",
  difficulty: "hard",
  topics: ["graphs", "bfs/dfs", "strings"],
  intro:
    "A machine's setup is a row of dials, written as a string with one character per dial. An operator can turn one dial at a time to any position, but the machine must only ever sit in a setup that has been tested.",
  starter: `def fewest_turns(start: str, goal: str, tested: list[str]) -> int:
    """Fewest single-dial turns from start to goal through tested setups, or -1."""
    pass
`,
  parts: [
    {
      title: "Plan the changeover",
      prompt:
        "Implement fewest_turns(start, goal, tested). Every setup you land on, goal included, must be in tested; start is where the machine already is, so it doesn't have to be. All setups have the same length. If start equals goal, return 0. The last test has 32,768 tested setups.",
      tests: [
        { name: "three turns", code: 'assert fewest_turns("AAA", "BCA", ["BAA", "BBA", "BCA", "AAC"]) == 2\nassert fewest_turns("AAA", "BCD", ["BAA", "BCA", "BCD"]) == 3' },
        { name: "goal not tested", code: 'assert fewest_turns("AA", "BB", ["AB", "BA"]) == -1' },
        { name: "no route", code: 'assert fewest_turns("AAA", "CCC", ["AAB", "CCB", "CCC"]) == -1' },
        { name: "already there", code: 'assert fewest_turns("Q7", "Q7", []) == 0' },
        { name: "takes the shorter way", code: 'assert fewest_turns("00", "22", ["01", "11", "12", "22", "20"]) == 2' },
        { name: "a detour is needed", code: 'assert fewest_turns("00", "11", ["02", "12", "11"]) == 3' },
        { name: "32,768 setups", code: 'import itertools\ntested = ["".join(p) for p in itertools.product("01234567", repeat=5)]\nassert fewest_turns("00000", "77777", tested) == 5' },
      ],
      hints: [
        "If each tested setup were a place on a map, what would a road between two of them mean?",
        "The fewest steps through a graph where every step costs the same is a breadth-first search.",
        "Before searching, decide how to find a setup's neighbors without comparing it to every other one. What do two setups that differ in one dial share?",
        "Mark a setup as seen when you add it to the queue, not when you take it out, or the queue fills with repeats. Grouping setups by the pattern with one dial blanked out finds neighbors fast.",
      ],
    },
  ],
};
