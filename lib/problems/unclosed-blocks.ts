import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "unclosed-blocks",
  title: "Unclosed Blocks",
  kind: "classic",
  difficulty: "easy",
  topics: ["stacks", "strings"],
  intro:
    "A deploy tool reads templates that open and close blocks with (), [] and {}. When a template is broken, the author wants to be sent to the exact spot, not told that something is wrong somewhere.",
  starter: `def first_problem(template: str) -> int:
    """Index of the bracket that breaks the template, or -1 if every block closes properly."""
    pass
`,
  parts: [
    {
      title: "Point at the bracket",
      prompt:
        "Implement first_problem(template). Read left to right. A closing bracket must match the most recent block that is still open; if it doesn't, or nothing is open, return that closing bracket's index. If you reach the end with blocks still open, return the index of the first one that never closed. Return -1 for a healthy template. Every other character is plain text.",
      tests: [
        { name: "healthy template", code: 'assert first_problem("run(jobs[0]) {ok}") == -1' },
        { name: "wrong closer", code: 'assert first_problem("a(b]c)") == 3' },
        { name: "closer with nothing open", code: 'assert first_problem("ok) (then") == 2' },
        { name: "crossed blocks", code: 'assert first_problem("x(y[z)w]") == 5' },
        { name: "never closed", code: 'assert first_problem("x{y(z)") == 1' },
        { name: "two never closed", code: 'assert first_problem("[a{b(c)") == 0' },
        { name: "no brackets", code: 'assert first_problem("") == -1\nassert first_problem("plain text") == -1' },
        { name: "100,000 deep", code: 'assert first_problem("(" * 100000 + ")" * 100000) == -1' },
      ],
      hints: [
        "When you meet a closing bracket, which of the blocks you've opened so far has to be the one it closes?",
        "The last block opened is the first that must close. That order is what a stack gives you.",
        "Start with the opening brackets: remember each one, and where it was. What will a closing bracket need to compare itself with?",
        "Check for an empty stack before you look at its top, and keep the index with each bracket so that at the end you can return the oldest one left.",
      ],
    },
  ],
};
