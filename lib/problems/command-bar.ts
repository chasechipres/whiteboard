import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "command-bar",
  title: "Command Bar Suggestions",
  kind: "classic",
  difficulty: "hard",
  topics: ["tries", "design", "strings"],
  intro:
    "An editor's command bar suggests commands as you type, with the ones you use most on top. Suggestions have to keep up with fast typing, and learn from every command you run.",
  starter: `class CommandBar:
    def __init__(self, uses: dict[str, int]):
        """uses maps each known command to how many times it has been run."""
        pass

    def suggest(self, prefix: str) -> list[str]:
        """Up to three commands that start with prefix, most used first."""
        pass

    def ran(self, command: str) -> None:
        """Count one more use of command, which may be new."""
        pass
`,
  parts: [
    {
      title: "Suggest while typing",
      prompt:
        "Implement CommandBar. suggest(prefix) returns up to three commands that start with prefix, most used first, and alphabetically when they're tied. An empty prefix matches every command. ran(command) adds one use, and later suggestions reflect it. The last test has 20,000 commands and 20,000 suggestions, so checking every command each time will be too slow.",
      tests: [
        { name: "most used first", code: 'bar = CommandBar({"open file": 5, "open folder": 9, "close": 7})\nassert bar.suggest("open") == ["open folder", "open file"]' },
        { name: "ties go alphabetically", code: 'bar = CommandBar({"save as": 2, "save": 2, "save all": 2})\nassert bar.suggest("sa") == ["save", "save all", "save as"]' },
        { name: "three at most", code: 'bar = CommandBar({"a1": 1, "a2": 2, "a3": 3, "a4": 4})\nassert bar.suggest("a") == ["a4", "a3", "a2"]' },
        { name: "nothing matches", code: 'assert CommandBar({"open": 1}).suggest("x") == []\nassert CommandBar({}).suggest("") == []' },
        { name: "learns from use", code: 'bar = CommandBar({"a1": 5, "a2": 5, "a3": 5, "a4": 5})\nbar.ran("a4")\nassert bar.suggest("a") == ["a4", "a1", "a2"]\nbar.ran("a3")\nbar.ran("a3")\nassert bar.suggest("a") == ["a3", "a4", "a1"]' },
        { name: "learns new commands", code: 'bar = CommandBar({"open": 1})\nbar.ran("oops")\nassert bar.suggest("o") == ["oops", "open"]\nassert bar.suggest("") == ["oops", "open"]' },
        { name: "whole command as prefix", code: 'bar = CommandBar({"run": 1, "run tests": 3})\nassert bar.suggest("run") == ["run tests", "run"]\nassert bar.suggest("run t") == ["run tests"]' },
        { name: "20,000 commands", code: 'bar = CommandBar({f"cmd{i:05d}": i for i in range(20000)})\nfor i in range(20000):\n    top = bar.suggest(f"cmd{i // 100:03d}"[:4 + i % 3])\nassert bar.suggest("cmd") == ["cmd19999", "cmd19998", "cmd19997"]\nassert bar.suggest("cmd000") == ["cmd00099", "cmd00098", "cmd00097"]' },
      ],
      hints: [
        "Everything typed so far is the start of a command. How could you avoid looking at commands that start some other way?",
        "A trie has one spot for every prefix. Keep the best three at each spot, and a suggestion becomes a lookup.",
        "Take ran first, for one command: which prefixes does it belong to, and which of them could need a new top three? What does the constructor have in common with it?",
        "A count only ever goes up, so running a command can only push it higher in its own prefixes. Check that a command already in the top three isn't added twice.",
      ],
    },
  ],
};
