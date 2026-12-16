import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "config-store",
  title: "Versioned Config Store",
  kind: "multipart",
  difficulty: "medium",
  topics: ["design", "binary search"],
  inspiredBy: "Time-based key-value stores are often reported in OpenAI coding rounds (public interview write-ups).",
  intro:
    "Build a config store for a fleet of training jobs. Jobs need to read a setting as it was at any point in time, so nothing is overwritten.",
  starter: `class ConfigStore:
    def __init__(self):
        pass

    def set(self, key: str, value, at: int) -> None:
        pass

    def get(self, key: str):
        pass
`,
  parts: [
    {
      title: "Part 1: set and read the latest",
      prompt:
        "set(key, value, at) records value for key at integer time at. For each key, times only go up. get(key) returns the most recent value, or None if the key was never set.",
      tests: [
        { name: "latest wins", code: 's = ConfigStore()\ns.set("lr", 0.1, 1)\ns.set("lr", 0.05, 7)\nassert s.get("lr") == 0.05' },
        { name: "missing key", code: 'assert ConfigStore().get("nope") is None' },
        { name: "keys are separate", code: 's = ConfigStore()\ns.set("a", 1, 1)\ns.set("b", 2, 2)\nassert s.get("a") == 1 and s.get("b") == 2' },
      ],
      hints: [
        "If you'll later need every past value, should set replace anything?",
        "Keep a list of (time, value) per key; the latest is the last item.",
        "Use a dict from key to a list. set appends (at, value). get returns the last value, or None if the key is absent.",
        "Return None, not -1 or an exception, for a key that was never set.",
      ],
    },
    {
      title: "Part 2: read as of a time",
      prompt:
        "get(key, at=None): with at given, return the value whose time is the latest one at or before at, or None if the key had no value yet. Make it O(log n) per read; a key can have 100,000 versions.",
      tests: [
        { name: "as of a time", code: 's = ConfigStore()\ns.set("lr", "a", 1)\ns.set("lr", "b", 5)\ns.set("lr", "c", 9)\nassert s.get("lr", 1) == "a"\nassert s.get("lr", 4) == "a"\nassert s.get("lr", 5) == "b"\nassert s.get("lr", 100) == "c"' },
        { name: "before the first write", code: 's = ConfigStore()\ns.set("lr", "a", 3)\nassert s.get("lr", 2) is None' },
        { name: "latest still works", code: 's = ConfigStore()\ns.set("k", 1, 1)\ns.set("k", 2, 2)\nassert s.get("k") == 2' },
        { name: "100,000 versions", code: 's = ConfigStore()\nfor t in range(0, 200000, 2):\n    s.set("k", t, t)\nfor q in range(1, 200000, 14):\n    assert s.get("k", q) == q - 1' },
      ],
      hints: [
        "The times for one key are already sorted. What search does that make possible?",
        "Binary search the times for the rightmost one at or before at; the bisect module does this.",
        "Keep a parallel list of times per key. Use bisect_right(times, at); if the index is 0 return None, else return values[index - 1].",
        "bisect_left would skip a write that happened exactly at time at. Use bisect_right and subtract one.",
      ],
    },
    {
      title: "Part 3: deletes and listing",
      prompt:
        "Add delete(key, at): from time at on, the key reads as None (earlier times still see old values; a later set brings it back). Add keys(at=None): a sorted list of keys that have a value at that time (latest if at is None).",
      tests: [
        { name: "delete hides later reads", code: 's = ConfigStore()\ns.set("k", 1, 1)\ns.delete("k", 5)\nassert s.get("k", 4) == 1\nassert s.get("k", 5) is None\nassert s.get("k") is None' },
        { name: "set after delete", code: 's = ConfigStore()\ns.set("k", 1, 1)\ns.delete("k", 2)\ns.set("k", 3, 3)\nassert s.get("k") == 3 and s.get("k", 2) is None' },
        { name: "keys at a time", code: 's = ConfigStore()\ns.set("b", 1, 1)\ns.set("a", 1, 2)\ns.delete("b", 3)\nassert s.keys(2) == ["a", "b"]\nassert s.keys() == ["a"]\nassert s.keys(0) == []' },
      ],
      hints: [
        "Could a delete be stored the same way as any other write?",
        "Record a delete as a write of a special marker (a tombstone), and treat it as None on read.",
        "Make a sentinel like _DELETED = object(). delete appends (at, _DELETED). In get, map the sentinel to None. keys(at) checks every key with get(key, at) is not None, then sorts.",
        "Compare against the sentinel with 'is', and make sure keys() uses the same as-of logic as get so deleted keys drop out.",
      ],
    },
  ],
};
