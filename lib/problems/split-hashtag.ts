import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "split-hashtag",
  title: "Split the Hashtag",
  kind: "classic",
  difficulty: "medium",
  topics: ["dynamic programming", "strings"],
  intro:
    "Hashtags run their words together. A search team wants to break each tag back into dictionary words, and the reading with the fewest words is usually the one people meant.",
  starter: `def fewest_words(tag: str, words: list[str]) -> int:
    """Fewest dictionary words that spell the whole tag, or -1."""
    pass
`,
  parts: [
    {
      title: "Read the tag",
      prompt:
        "Implement fewest_words(tag, words). The words must cover the whole tag in order, with nothing left over, and a word can be used more than once. An empty tag needs 0 words. The last test is a tag of 2,001 characters with no valid reading, so trying every way to split it won't finish.",
      tests: [
        { name: "two words", code: 'assert fewest_words("rainyday", ["rainy", "day", "rain"]) == 2' },
        { name: "fewest wins over longest first", code: 'assert fewest_words("abcdef", ["abcd", "e", "f", "abc", "def"]) == 2' },
        { name: "a word used twice", code: 'assert fewest_words("gogogo", ["go"]) == 3' },
        { name: "one letter left over", code: 'assert fewest_words("sunsets", ["sun", "set"]) == -1' },
        { name: "a greedy start gets stuck", code: 'assert fewest_words("teapot", ["teap", "tea", "pot"]) == 2' },
        { name: "empty tag", code: 'assert fewest_words("", ["a"]) == 0' },
        { name: "2,001 characters", code: 'assert fewest_words("a" * 2000 + "b", ["a", "aa", "aaa", "aaaa"]) == -1\nassert fewest_words("a" * 2000, ["a", "aa", "aaa", "aaaa"]) == 500' },
      ],
      hints: [
        "Suppose you already knew the best answer for every shorter beginning of the tag. What would the last word tell you?",
        "This is dynamic programming over positions: the fewest words that spell the first i characters, built from smaller i.",
        "Say in words what your table holds at position i, and what it holds at position 0. Then ask which earlier positions a single word could connect to i.",
        "Taking the longest word that fits can walk into a dead end, so keep every position's best. Mark positions no words can reach so they're never built on.",
      ],
    },
  ],
};
