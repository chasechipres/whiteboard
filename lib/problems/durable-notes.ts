import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "durable-notes",
  title: "Durable Notes",
  kind: "multipart",
  difficulty: "hard",
  topics: ["parsing", "strings", "design"],
  intro:
    "Build the storage layer of a notes app, down to the bytes. Notes have to come back exactly as they were, fit into files of a fixed size, and survive the power going out in the middle of a write.",
  starter: `def pack(notes: dict[str, str]) -> bytes:
    pass


def unpack(data: bytes) -> dict[str, str]:
    pass
`,
  parts: [
    {
      title: "Part 1: to bytes and back",
      prompt:
        "Write pack(notes) and unpack(data) so that unpack(pack(notes)) == notes. Keys and values are strings of any characters, in any language, and can be empty. The format is yours to design: no json, pickle, repr or eval.",
      tests: [
        { name: "one note", code: 'assert unpack(pack({"todo": "milk"})) == {"todo": "milk"}' },
        { name: "gives bytes", code: 'assert type(pack({"a": "b"})) == bytes' },
        { name: "no notes, empty notes", code: 'assert unpack(pack({})) == {}\nassert unpack(pack({"": "", "a": ""})) == {"": "", "a": ""}' },
        { name: "awkward characters", code: 'notes = {"a:b,c=d": "1:2\\n3|4;", "12": "\\x00\\\\", "{}": "\\"quoted\\""}\nassert unpack(pack(notes)) == notes' },
        { name: "every language", code: 'notes = {"crème": "brûlée", "日本": "寿司", "emoji": "🍣🍜"}\nassert unpack(pack(notes)) == notes' },
        { name: "20,000 notes", code: 'notes = {f"note {i}": "text " * (i % 5) for i in range(20000)}\nassert unpack(pack(notes)) == notes' },
      ],
      hints: [
        "If you put a separator between two notes, what happens to a note that contains the separator?",
        "Write the length in front of each string. Then the reader knows how much to take and never has to look at the content.",
        "Get a single string to bytes and back first, with its length in front. How will the reader know where the length itself ends?",
        "Count bytes after encoding, not characters: é and 🍣 take more than one byte. Move a position forward instead of cutting the front off data each time.",
      ],
    },
    {
      title: "Part 2: files of a fixed size",
      prompt:
        "The disk only takes small files. Add split(data, size), which cuts packed bytes into a list of files of at most size bytes each, where size is at least 16, and join(files), which puts them back together. Files can come back from the disk in any order, so each one needs whatever join uses to sort them. There are always fewer than 4 billion files. Even empty data makes at least one file.",
      tests: [
        { name: "small enough files", code: 'files = split(b"x" * 1000, 64)\nassert max(len(f) for f in files) <= 64\nassert join(files) == b"x" * 1000' },
        { name: "in any order", code: "data = bytes(range(256)) * 4\nfiles = split(data, 16)\nassert join(files[::-1]) == data\nassert join(files[1::2] + files[0::2]) == data" },
        { name: "order beyond ten and 256 files", code: "data = bytes(i * 7 % 251 for i in range(9000))\nfiles = split(data, 20)\nassert len(files) > 300\nassert join(sorted(files, key=lambda f: f[::-1])) == data" },
        { name: "empty and tiny data", code: 'assert len(split(b"", 16)) >= 1\nassert join(split(b"", 16)) == b""\nassert join(split(b"a", 16)) == b"a"' },
        { name: "not wasteful", code: 'assert len(split(b"x" * 10000, 100)) <= 110' },
        { name: "whole trip", code: 'notes = {f"k{i}": "värde" * i for i in range(40)}\nfiles = split(pack(notes), 32)\nassert unpack(join(files[::-1])) == notes' },
      ],
      hints: [
        "What does join need to know about a file that it can't tell from the file's position in the list?",
        "Give every file a short header with its number, and put the data after it. Sort by that number when joining.",
        "Choose the header first: how many bytes are always enough for a number below 4 billion? That tells you how much data fits in each file.",
        "Use a header of a fixed width and turn it back into a number before sorting. Numbers written as text sort 10 before 2.",
      ],
    },
    {
      title: "Part 3: when the power goes out",
      prompt:
        "Rewriting everything for each change is slow, so changes now go to the end of a log. Add set_record(key, value) and delete_record(key), which return the bytes to append, and replay(log), which applies all records in order and returns the notes. A power cut can leave the last record unfinished, cut at any byte: replay ignores it and keeps everything before it. Deleting a missing key does nothing.",
      tests: [
        { name: "later records win", code: 'log = set_record("a", "1") + set_record("b", "2") + set_record("a", "3")\nassert replay(log) == {"a": "3", "b": "2"}' },
        { name: "deletes", code: 'log = set_record("a", "1") + delete_record("a") + delete_record("zz")\nassert replay(log) == {}\nassert replay(log + set_record("a", "2")) == {"a": "2"}' },
        { name: "empty log", code: 'assert replay(b"") == {}' },
        { name: "cut at every byte", code: 'before = set_record("a", "1") + set_record("né", "ü:2")\nfor last, after in [(set_record("a", "12345678901234"), {"a": "12345678901234", "né": "ü:2"}), (delete_record("né"), {"a": "1"})]:\n    for cut in range(len(last)):\n        assert replay(before + last[:cut]) == {"a": "1", "né": "ü:2"}\n    assert replay(before + last) == after' },
        { name: "an empty value isn't a delete", code: 'assert replay(set_record("a", "")) == {"a": ""}' },
        { name: "30,000 records", code: 'log = b"".join(set_record(f"k{i % 100}", str(i)) for i in range(30000))\nnotes = replay(log)\nassert len(notes) == 100 and notes["k99"] == "29999"' },
      ],
      hints: [
        "While reading a record, how can you tell that the log stops before the record does?",
        "Start each record with its kind and its lengths. Before you use a record, check that all of the bytes it promises are really there.",
        "Decide what a record looks like, for a set and for a delete. Then list the places where a cut could fall inside it.",
        "A cut can also land inside the lengths. With lengths of a fixed width, check that the header is complete, then that the content is. A slice past the end gives you fewer bytes without an error.",
      ],
    },
  ],
};
