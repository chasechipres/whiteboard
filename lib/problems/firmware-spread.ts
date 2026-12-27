import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "firmware-spread",
  title: "Firmware Spread",
  kind: "classic",
  difficulty: "medium",
  topics: ["graphs", "bfs/dfs"],
  intro:
    "Sensors on a factory floor pass new firmware to each other. In every round, each updated sensor updates the ones directly above, below, left and right of it. The plant manager wants to know when the whole floor is done.",
  starter: `def rounds_needed(floor: list[str]) -> int:
    """Rounds until every sensor is updated, or -1 if some never will be."""
    pass
`,
  parts: [
    {
      title: "Count the rounds",
      prompt:
        "Implement rounds_needed(floor). Each string is one row, and all rows are the same length: 'U' is an updated sensor, 'o' an old one, and '.' has no sensor. Return 0 if nothing is old. The last test is a 400 by 400 floor with one updated sensor in a corner.",
      tests: [
        { name: "from one corner", code: 'assert rounds_needed(["Uoo", "o.o", "ooo"]) == 4' },
        { name: "two starting points", code: 'assert rounds_needed(["Uoooo", "....o", "Uoooo"]) == 5' },
        { name: "cut off", code: 'assert rounds_needed(["Uo.o"]) == -1' },
        { name: "nothing old", code: 'assert rounds_needed(["U.", ".U"]) == 0\nassert rounds_needed([]) == 0' },
        { name: "nobody updated", code: 'assert rounds_needed(["oo"]) == -1' },
        { name: "diagonals don't count", code: 'assert rounds_needed(["U.", ".o"]) == -1' },
        { name: "400 x 400", code: 'floor = ["U" + "o" * 399] + ["o" * 400] * 399\nassert rounds_needed(floor) == 798' },
      ],
      hints: [
        "In round five, which sensors can possibly pass on something new?",
        "It's a breadth-first search that starts from every updated sensor at once, moving outwards one round at a time.",
        "Set up the first round: collect all the updated sensors together, and count the old ones. What should one round do to that collection and that count?",
        "Starting a separate search from each 'U' gives the wrong count. Put them all in the queue before you begin, and use the count of old sensors left to tell -1 from done.",
      ],
    },
  ],
};
