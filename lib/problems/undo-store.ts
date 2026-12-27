import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "undo-store",
  title: "Store with Second Thoughts",
  kind: "multipart",
  difficulty: "medium",
  topics: ["design", "hashing", "stacks"],
  intro:
    "Build a small in-memory store for an admin tool. People try out a batch of changes, look at the result, and either keep the batch or take it all back. Batches can hold smaller batches.",
  starter: `class Store:
    def __init__(self):
        pass

    def set(self, key: str, value) -> None:
        pass

    def get(self, key: str):
        pass

    def delete(self, key: str) -> bool:
        pass

    def count(self, value) -> int:
        """How many keys hold value right now."""
        pass
`,
  parts: [
    {
      title: "Part 1: store and count",
      prompt:
        "set(key, value) stores or replaces a value; values can be used as dictionary keys and are never None. get(key) returns the value, or None if there isn't one. delete(key) removes the key and returns True, or returns False if it wasn't there. count(value) returns how many keys hold that value, in O(1).",
      tests: [
        { name: "set and get", code: 's = Store()\ns.set("a", 1)\ns.set("a", 2)\nassert s.get("a") == 2\nassert s.get("b") == None' },
        { name: "delete", code: 's = Store()\ns.set("a", 1)\nassert s.delete("a") == True\nassert s.delete("a") == False\nassert s.get("a") == None' },
        { name: "count follows changes", code: 's = Store()\ns.set("a", "on")\ns.set("b", "on")\nassert s.count("on") == 2\ns.set("a", "off")\nassert s.count("on") == 1\ns.delete("b")\nassert s.count("on") == 0\nassert s.count("never") == 0' },
        { name: "same value again", code: 's = Store()\ns.set("a", 5)\ns.set("a", 5)\nassert s.count(5) == 1' },
        { name: "50,000 counts", code: "s = Store()\nfor i in range(50000):\n    s.set(i, i % 7)\n    s.count(3)\nassert s.count(3) == 7143" },
      ],
      hints: [
        "count has to answer without looking at every key. What would you keep up to date for it?",
        "Keep a second dictionary from each value to how many keys hold it, and adjust it in every method that changes something.",
        "Take set on a key that already has a value: which two numbers change? Write that first, since delete needs half of it.",
        "Setting the same value twice must not count it twice. Lower the old value's count before you raise the new one's.",
      ],
    },
    {
      title: "Part 2: batches",
      prompt:
        "begin() starts a batch, and batches can be nested. rollback() undoes everything since the most recent open batch began and closes it. commit() closes the most recent open batch and keeps its changes, which then belong to the batch around it, if there is one. Both return True, or False if no batch is open. get and count always show the current state.",
      tests: [
        { name: "take it back", code: 's = Store()\ns.set("a", 1)\ns.begin()\ns.set("a", 2)\ns.set("b", 2)\ns.delete("a")\nassert s.rollback() == True\nassert s.get("a") == 1\nassert s.get("b") == None\nassert s.count(1) == 1 and s.count(2) == 0' },
        { name: "keep it", code: 's = Store()\ns.begin()\ns.set("a", 1)\nassert s.commit() == True\nassert s.get("a") == 1\nassert s.rollback() == False' },
        { name: "no batch open", code: "s = Store()\nassert s.commit() == False\nassert s.rollback() == False" },
        { name: "inner rollback only", code: 's = Store()\ns.begin()\ns.set("a", 1)\ns.begin()\ns.set("a", 2)\ns.rollback()\nassert s.get("a") == 1\ns.commit()\nassert s.get("a") == 1' },
        { name: "outer rollback undoes a kept batch", code: 's = Store()\ns.set("a", 0)\ns.begin()\ns.set("b", 1)\ns.begin()\ns.set("a", 2)\ns.commit()\nassert s.get("a") == 2\ns.rollback()\nassert s.get("a") == 0\nassert s.get("b") == None' },
        { name: "delete, then undo", code: 's = Store()\ns.set("a", 7)\ns.begin()\ns.delete("a")\nassert s.count(7) == 0\ns.rollback()\nassert s.get("a") == 7 and s.count(7) == 1' },
      ],
      hints: [
        "To undo a batch, what must you know about each key it touched?",
        "Keep a stack of open batches. A batch either remembers a copy of everything, or just each touched key's value from before the batch.",
        "Decide what begin puts on the stack, then write rollback using only that. Leave commit until the two of them work.",
        "On commit, the outer batch must be able to undo the inner one's changes too. Where both touched a key, the outer batch's older value is the one to keep.",
      ],
    },
    {
      title: "Part 3: big stores, small batches",
      prompt:
        "The store now holds 100,000 keys, and tools open thousands of tiny batches. begin, commit and rollback may only take time in proportion to what the batch changed, not to the size of the store. Also add changed(): a sorted list of the keys whose value is different now from when the most recent open batch began, or [] if no batch is open.",
      tests: [
        { name: "what changed", code: 's = Store()\ns.set("a", 1)\ns.set("b", 1)\ns.begin()\ns.set("c", 3)\ns.delete("b")\nassert s.changed() == ["b", "c"]' },
        { name: "20,000 tiny batches", code: 's = Store()\nfor i in range(100000):\n    s.set(f"k{i}", 0)\nfor i in range(20000):\n    s.begin()\n    s.set(f"k{i}", 1)\n    s.rollback()\nassert s.count(0) == 100000 and s.count(1) == 0' },
        { name: "changed back isn't changed", code: 's = Store()\ns.set("a", 1)\ns.begin()\ns.set("a", 2)\ns.set("a", 1)\ns.set("n", 1)\ns.delete("n")\nassert s.changed() == []' },
        { name: "most recent batch only", code: 's = Store()\nassert s.changed() == []\ns.begin()\ns.set("a", 1)\ns.begin()\nassert s.changed() == []\ns.set("b", 1)\nassert s.changed() == ["b"]\ns.commit()\nassert s.changed() == ["a", "b"]' },
        { name: "3,000 nested batches", code: 's = Store()\nfor i in range(3000):\n    s.begin()\n    s.set("x", i + 1)\n    s.set(f"k{i}", i)\nfor i in range(1000):\n    s.commit()\nassert s.get("x") == 3000\ns.rollback()\nassert s.get("x") == 1999\nassert s.get("k1999") == None and s.get("k1998") == 1998' },
      ],
      hints: [
        "If a batch changes one key out of 100,000, what's the least you could write down to undo it?",
        "For each open batch, record a touched key's old value the first time the batch touches it. Undoing means putting those back.",
        "Find the one place every change goes through, and record the old value there. What should happen when the same batch touches the key again?",
        "A key that didn't exist needs its own marker, so that undo deletes it. Only the first old value in a batch counts; later ones are the batch's own changes.",
      ],
    },
  ],
};
