import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "same-part-kits",
  title: "Same-Part Kits",
  kind: "classic",
  difficulty: "easy",
  topics: ["hashing", "strings"],
  intro:
    "A repair shop labels each kit with one letter per part inside, in whatever order they were packed. Two kits are interchangeable when they hold exactly the same parts, so the shop wants interchangeable kits on one shelf.",
  starter: `def shelve_kits(kits: list[str]) -> list[list[str]]:
    """Group kits that hold the same parts, the same number of times."""
    pass
`,
  parts: [
    {
      title: "Fill the shelves",
      prompt:
        "Implement shelve_kits(kits). Each inner list is one shelf. Shelves are in the order their first kit appears in the input, and kits on a shelf keep their input order. The last test has 50,000 kits, so comparing every pair will be too slow.",
      tests: [
        { name: "two shelves", code: 'assert shelve_kits(["bolt", "gear", "blot", "rage"]) == [["bolt", "blot"], ["gear", "rage"]]' },
        { name: "counts matter", code: 'assert shelve_kits(["aab", "abb", "baa"]) == [["aab", "baa"], ["abb"]]' },
        { name: "same label twice", code: 'assert shelve_kits(["nut", "nut"]) == [["nut", "nut"]]' },
        { name: "an empty kit", code: 'assert shelve_kits(["", "a", ""]) == [["", ""], ["a"]]' },
        { name: "no kits", code: "assert shelve_kits([]) == []" },
        { name: "50,000 kits", code: 'kits = [f"{i:05d}" for i in range(50000)]\nassert len(shelve_kits(kits)) == 1876' },
      ],
      hints: [
        "What could you work out from a label that comes out identical for every kit on the same shelf?",
        "Give each kit a key that ignores packing order, and use a dictionary from that key to its shelf.",
        "Settle the key first: turn a label into something that's equal for bolt and blot, and different for aab and abb. What can a dictionary key be?",
        "A list can't be a dictionary key, so turn the sorted letters into a string or tuple. A plain set of letters loses the counts.",
      ],
    },
  ],
};
