import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "keypad-trace",
  title: "Trace the Code",
  kind: "classic",
  difficulty: "medium",
  topics: ["backtracking", "bfs/dfs"],
  intro:
    "A door opens when you slide a finger over its letter pad and spell the code without lifting. The installer needs to know whether a code can be traced on a pad before printing the cards.",
  starter: `def can_trace(pad: list[str], code: str) -> bool:
    """True if code can be spelled by sliding over neighboring keys."""
    pass
`,
  parts: [
    {
      title: "Follow the finger",
      prompt:
        "Implement can_trace(pad, code). Each string is one row of keys, and all rows are the same length. The finger moves up, down, left or right to the next letter, and can't use the same key twice in one code. An empty code can always be traced.",
      tests: [
        { name: "bends around", code: 'assert can_trace(["CAT", "XRS", "DOG"], "CARS") == True' },
        { name: "no diagonal moves", code: 'assert can_trace(["AB", "CD"], "AD") == False' },
        { name: "no key twice", code: 'assert can_trace(["AB"], "ABA") == False' },
        { name: "wrong turn first", code: 'assert can_trace(["ABC", "BXX", "CDE"], "ABCDE") == True' },
        { name: "has to back out of a dead end", code: 'assert can_trace(["AAB", "AXA", "AAC"], "AAAAAC") == True' },
        { name: "one key", code: 'assert can_trace(["A"], "A") == True\nassert can_trace(["A"], "B") == False' },
        { name: "empty code", code: 'assert can_trace(["A"], "") == True' },
        { name: "every key in use", code: 'assert can_trace(["ABC", "FED", "GHI"], "ABCDEFGHI") == True\nassert can_trace(["ABC", "FED", "GHI"], "ABCDEFGHIH") == False' },
        { name: "60 x 60 pad", code: 'pad = ["AB" * 30, "BA" * 30] * 30\nassert can_trace(pad, "AB" * 40) == True\nassert can_trace(pad, "AB" * 2 + "C") == False' },
      ],
      hints: [
        "Say your finger is on the third letter and gets stuck. What do you have to undo before trying another way?",
        "This is backtracking: try a neighbor, go on from there, and if it fails, free the key and try the next neighbor.",
        "Write a helper that answers one question: from this key, can the rest of the code be spelled? What must it know about the keys already used?",
        "Mark a key as used before you move on from it, and free it again when that way fails. If you never free keys, a wrong first turn blocks the right one.",
      ],
    },
  ],
};
