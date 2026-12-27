import type { Problem } from "../types.ts";

// Reads at most 1,000 examples, so a reader that never ends fails its test instead of filling up memory.
const READ = `from itertools import islice
def read(reader):
    return list(islice(reader, 1000))
`;

export const problem: Problem = {
  id: "resumable-reader",
  title: "Resumable Reader",
  kind: "multipart",
  difficulty: "medium",
  topics: ["design", "arrays"],
  intro:
    "Build the reader that feeds training examples to a job. The examples are split over many shards. The job can be stopped at any moment, and when it comes back it must carry on with the very next example.",
  starter: `class ShardReader:
    def __init__(self, shards: list):
        """Each shard supports len(shard) and shard[i]."""
        pass

    def __iter__(self):
        return self

    def __next__(self):
        """The next example, or raise StopIteration after the last one."""
        pass
`,
  parts: [
    {
      title: "Part 1: one after the other",
      prompt:
        "Make ShardReader an iterator that gives every example of the first shard, then the second, and so on. Shards can be empty. Once it's finished it stays finished. Read examples one at a time with shard[i]: a shard may be far too big to copy.",
      tests: [
        { name: "in order", code: READ + 'assert read(ShardReader([["a", "b"], ["c"]])) == ["a", "b", "c"]' },
        { name: "empty shards", code: READ + "assert read(ShardReader([[], [1], [], [], [2, 3], []])) == [1, 2, 3]\nassert read(ShardReader([])) == []" },
        { name: "one at a time", code: READ + 'r = ShardReader([[1, 2], [3]])\nassert next(r) == 1\nassert next(r) == 2\nassert read(r) == [3]' },
        { name: "stays finished", code: READ + "r = ShardReader([[1]])\nassert read(r) == [1]\nassert next(r, None) == None\nassert next(r, None) == None" },
        { name: "None is an example too", code: READ + "assert read(ShardReader([[None, 0], [None]])) == [None, 0, None]" },
        { name: "a huge shard", code: "r = ShardReader([range(10**9), [5]])\nassert [next(r) for _ in range(3)] == [0, 1, 2]" },
      ],
      hints: [
        "What's the least you need to remember between two calls to know which example comes next?",
        "Two numbers are enough: which shard you're in, and how far into it you are.",
        "Before you hand out an example, make sure your position points at a real one. What should happen if you're at the end of a shard, or in an empty one?",
        "Several empty shards can come in a row, so move on with a while, not an if. A return of None isn't the end; only StopIteration is.",
      ],
    },
    {
      title: "Part 2: stop and carry on",
      prompt:
        "Add state(), which returns the reader's position, and let the constructor take it: ShardReader(shards, state=None). A reader made with a state continues with exactly the example the old reader would have given next. The state has to survive json.dumps and json.loads, must not contain the examples themselves, and doesn't change when the old reader reads on.",
      tests: [
        { name: "carry on in the middle", code: READ + 'shards = [["a", "b"], ["c", "d"]]\nr = ShardReader(shards)\nnext(r)\nassert read(ShardReader(shards, r.state())) == ["b", "c", "d"]' },
        { name: "every stopping point", code: READ + "shards = [[1, 2], [], [3], [], [4, 5]]\nleft = []\nfor stop in range(6):\n    r = ShardReader(shards)\n    for _ in range(stop):\n        next(r)\n    left.append(read(ShardReader(shards, r.state())))\nassert left == [[1, 2, 3, 4, 5], [2, 3, 4, 5], [3, 4, 5], [4, 5], [5], []]" },
        { name: "through a file", code: READ + 'import json\nshards = [["a"], ["b", "c"]]\nr = ShardReader(shards)\nnext(r)\nsaved = json.dumps(r.state())\nassert read(ShardReader(shards, json.loads(saved))) == ["b", "c"]' },
        { name: "old state stays put", code: READ + "shards = [[1, 2, 3, 4]]\nr = ShardReader(shards)\nnext(r)\ns = r.state()\nnext(r)\nnext(r)\nassert read(ShardReader(shards, s)) == [2, 3, 4]\nassert read(ShardReader(shards, s)) == [2, 3, 4]" },
        { name: "small state", code: "import json\nshards = [range(10**9)]\nr = ShardReader(shards)\nfor _ in range(1000):\n    next(r)\nassert len(json.dumps(r.state())) < 200" },
      ],
      hints: [
        "You already remember where you are. What of it does a new reader need, and what does it have already?",
        "Return your position as a plain dictionary or list of numbers, and start from those numbers when a state is given.",
        "Write state() so that it builds something new every time. Then have the constructor put those same numbers back.",
        "If you return the dictionary the reader itself updates, saved states move along with it. A state saved after the last example of a shard must not repeat it or skip one.",
      ],
    },
    {
      title: "Part 3: skip ahead",
      prompt:
        "Add skip(n): move forward past the next n examples without reading any of them, and return how many were skipped, which is fewer than n if the examples run out. n is at least 0. It must take time in proportion to the number of shards passed, not the number of examples. A state saved after a skip works like any other.",
      tests: [
        { name: "inside a shard", code: READ + "r = ShardReader([[1, 2, 3, 4]])\nassert r.skip(2) == 2\nassert read(r) == [3, 4]" },
        { name: "across shards", code: READ + "r = ShardReader([[1, 2], [], [3, 4], [5]])\nnext(r)\nassert r.skip(3) == 3\nassert read(r) == [5]" },
        { name: "to the exact end of a shard", code: "r = ShardReader([[1, 2], [3]])\nassert r.skip(2) == 2\nassert next(r) == 3" },
        { name: "past the end", code: READ + "r = ShardReader([[1, 2], [3]])\nnext(r)\nassert r.skip(10) == 2\nassert read(r) == []\nassert r.skip(1) == 0" },
        { name: "nothing to skip", code: "r = ShardReader([[1]])\nassert r.skip(0) == 0\nassert next(r) == 1" },
        { name: "billions of examples", code: "shards = [range(10**9), range(10**9)]\nr = ShardReader(shards)\nassert r.skip(10**9 + 5) == 10**9 + 5\ns = r.state()\nassert next(r) == 5\nassert next(ShardReader(shards, s)) == 5" },
        { name: "doesn't read", code: "class Counted:\n    reads = 0\n    def __len__(self):\n        return 50\n    def __getitem__(self, i):\n        Counted.reads += 1\n        return i\nr = ShardReader([Counted(), Counted()])\nr.skip(70)\nassert Counted.reads == 0\nassert next(r) == 20" },
      ],
      hints: [
        "If the skip is bigger than what's left in this shard, what do you know without reading anything?",
        "Each shard's length tells you how many examples it still holds, so you can pass a whole shard in one step.",
        "Work out how many examples are left in the current shard, and compare that with how many you still have to skip. What changes when the shard is used up?",
        "Count what you really skipped, not what was asked for. When the skip ends exactly at a shard's end, the next read has to move on to the next shard.",
      ],
    },
  ],
};
