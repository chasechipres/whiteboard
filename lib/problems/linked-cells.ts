import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "linked-cells",
  title: "Linked Cells",
  kind: "multipart",
  difficulty: "hard",
  topics: ["graphs", "parsing", "design"],
  intro:
    "Build the heart of a small spreadsheet. Cells hold numbers or sums of other cells, everything stays up to date, and a mistake in one cell must not take the whole sheet down.",
  starter: `class Sheet:
    def __init__(self):
        pass

    def set(self, cell: str, text: str) -> None:
        """text is a whole number like "42", or a sum like "=A1+B2+3"."""
        pass

    def get(self, cell: str) -> int:
        pass
`,
  parts: [
    {
      title: "Part 1: numbers and sums",
      prompt:
        'set(cell, text) stores a whole number like "42" or "-7", or a sum: "=" followed by cell names and whole numbers joined by "+", with no spaces. Cell names are capital letters followed by digits, like B12. get(cell) returns the cell\'s value now, so a sum always follows later changes to the cells it uses. A cell that was never set is 0. No sum depends on itself in this part.',
      tests: [
        { name: "a number", code: 's = Sheet()\ns.set("A1", "42")\ns.set("A2", "-7")\nassert s.get("A1") == 42 and s.get("A2") == -7' },
        { name: "a sum", code: 's = Sheet()\ns.set("A1", "2")\ns.set("B1", "=A1+A1+10")\nassert s.get("B1") == 14' },
        { name: "follows changes", code: 's = Sheet()\ns.set("A1", "1")\ns.set("B1", "=A1+1")\ns.set("C1", "=B1+1")\nassert s.get("C1") == 3\ns.set("A1", "10")\nassert s.get("C1") == 12' },
        { name: "empty cells are zero", code: 's = Sheet()\nassert s.get("Z9") == 0\ns.set("A1", "=Z9+5")\nassert s.get("A1") == 5\ns.set("Z9", "1")\nassert s.get("A1") == 6' },
        { name: "replace a sum", code: 's = Sheet()\ns.set("A1", "1")\ns.set("B1", "=A1")\ns.set("B1", "8")\ns.set("A1", "100")\nassert s.get("B1") == 8' },
        { name: "long names", code: 's = Sheet()\ns.set("AB12", "3")\ns.set("AB1", "4")\ns.set("C1", "=AB12+AB1")\nassert s.get("C1") == 7' },
      ],
      hints: [
        "If you work out a sum when it's set, what goes wrong when one of its cells changes later?",
        "Store what was typed, not the result, and work out the value when someone asks. A sum's value is built from the values of its cells.",
        "Handle one piece of a sum at a time: it's either a number or a cell name. How can you tell, and what do you do with each?",
        "Treat a cell that was never set as 0 instead of letting the lookup fail. Negative numbers start with '-', so testing whether a piece is all digits isn't enough.",
      ],
    },
    {
      title: "Part 2: work things out once",
      prompt:
        "Sheets get big. Between two calls to set, each cell may be worked out at most once, however many sums use it and however often it's read. A change must still show up everywhere. The tests include a sheet where every cell adds the one above it to itself, 60 rows deep, and one that reads a large sum 20,000 times.",
      tests: [
        { name: "60 rows of doubling", code: 's = Sheet()\ns.set("A1", "1")\nfor i in range(2, 62):\n    s.set(f"A{i}", f"=A{i - 1}+A{i - 1}")\nassert s.get("A61") == 2**60' },
        { name: "still follows changes", code: 's = Sheet()\ns.set("A1", "1")\ns.set("B1", "=A1+A1")\ns.set("C1", "=B1+B1")\nassert s.get("C1") == 4\ns.set("A1", "3")\nassert s.get("C1") == 12\ns.set("B1", "=A1")\nassert s.get("C1") == 6' },
        { name: "20,000 reads of a large sum", code: 's = Sheet()\nfor i in range(2000):\n    s.set(f"A{i}", str(i))\ns.set("B1", "=" + "+".join(f"A{i}" for i in range(2000)))\ntotal = 0\nfor _ in range(20000):\n    total += s.get("B1")\nassert total == 1999000 * 20000' },
        { name: "an empty cell gets a value", code: 's = Sheet()\ns.set("A1", "=B1")\nassert s.get("A1") == 0\ns.set("B1", "5")\nassert s.get("A1") == 5' },
      ],
      hints: [
        "In the doubling sheet, how many times does your code work out A1 to answer for the last row?",
        "Remember each cell's value once you've worked it out. The question that's left is when a remembered value stops being true.",
        "Save results in a dictionary as you work them out, and look there first. What's the simplest safe thing to do with it when any cell is set?",
        "Throwing away every remembered value on each set is enough here. If you clear only the changed cell, the sums built on it keep their old values.",
      ],
    },
    {
      title: "Part 3: no going round in circles",
      prompt:
        "If a set would make any cell depend on itself, directly or through other cells, raise ValueError and leave the whole sheet exactly as it was. Pointing at an empty cell is fine, but it still counts as depending on it: it can close a circle later. Chains can be 1,200 cells long, too long for one nested call each, for get as well as for set.",
      tests: [
        { name: "shared cells aren't a circle", code: 's = Sheet()\ns.set("D1", "1")\ns.set("B1", "=D1")\ns.set("C1", "=D1")\ns.set("A1", "=B1+C1+D1")\nassert s.get("A1") == 3' },
        { name: "depends on itself", code: 's = Sheet()\ntry:\n    s.set("A1", "=A1+1")\n    raised = False\nexcept ValueError:\n    raised = True\nassert raised == True\nassert s.get("A1") == 0' },
        { name: "through other cells", code: 's = Sheet()\ns.set("A1", "=B1")\ns.set("B1", "=C1+1")\ntry:\n    s.set("C1", "=A1")\n    raised = False\nexcept ValueError:\n    raised = True\nassert raised == True' },
        { name: "nothing changed", code: 's = Sheet()\ns.set("A1", "5")\ns.set("B1", "=A1")\ntry:\n    s.set("A1", "=B1")\nexcept ValueError:\n    pass\nassert s.get("A1") == 5 and s.get("B1") == 5\ns.set("A1", "6")\nassert s.get("B1") == 6' },
        { name: "breaking a circle first", code: 's = Sheet()\ns.set("A1", "=B1")\ns.set("A1", "2")\ns.set("B1", "=A1")\nassert s.get("B1") == 2' },
        { name: "a chain of 1,200", code: 's = Sheet()\nfor i in range(1200, 0, -1):\n    s.set(f"A{i}", f"=A{i + 1}+1")\nassert s.get("A1") == 1200\ntry:\n    s.set("A1201", "=A1")\n    raised = False\nexcept ValueError:\n    raised = True\nassert raised == True\nassert s.get("A1") == 1200' },
      ],
      hints: [
        "Before you store a new sum, what question about the cells it mentions would tell you it closes a circle?",
        "Cells and the cells they use form a graph. A new sum closes a circle exactly when you can get from one of its cells back to the cell being set.",
        "Do the search before you change anything, so there's nothing to undo. From which cells does it start, and what are you looking for?",
        "Use a stack instead of recursion for the search, and for working out values. For values, a cell has to wait on the stack until all the cells it uses are done.",
      ],
    },
  ],
};
