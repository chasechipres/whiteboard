import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "smudged-badge",
  title: "Smudged Badge",
  kind: "classic",
  difficulty: "easy",
  topics: ["two pointers", "strings"],
  intro:
    "Badge codes at a warehouse read the same forwards and backwards, so a scanner can take them from either side. A smudge can make the scanner report one extra character. Security wants to accept a scan if it could be a real badge with at most one extra character.",
  starter: `def could_be_badge(scan: str) -> bool:
    """True if scan reads the same both ways, as it is or after dropping one character."""
    pass
`,
  parts: [
    {
      title: "Accept or reject",
      prompt:
        "Implement could_be_badge(scan). Characters must match exactly, so A and a are different. The last test has 300,000 characters, so trying each character in turn will be too slow.",
      tests: [
        { name: "clean badge", code: 'assert could_be_badge("K7X7K") == True' },
        { name: "extra near the end", code: 'assert could_be_badge("K7X7QK") == True' },
        { name: "extra near the start", code: 'assert could_be_badge("KQ7X7K") == True' },
        { name: "two extras", code: 'assert could_be_badge("KQ7X7ZK") == False' },
        { name: "either side looks droppable", code: 'assert could_be_badge("abbab") == True\nassert could_be_badge("deeee") == True' },
        { name: "very short", code: 'assert could_be_badge("") == True\nassert could_be_badge("ab") == True\nassert could_be_badge("abc") == False' },
        { name: "300,000 characters", code: 'assert could_be_badge("ab" + "c" * 300000 + "de") == False' },
      ],
      hints: [
        "If you compare the code from both ends towards the middle, what does the first mismatch tell you about where the extra character is?",
        "Use two pointers moving inwards. At the first mismatch the extra character has to be one of those two.",
        "Write a small check that says whether one stretch of the scan reads the same both ways. Then ask what's left to check when two ends disagree.",
        "Don't pick a side by peeking at the next character: both can look right. Test both remaining stretches, and accept if either one works.",
      ],
    },
  ],
};
