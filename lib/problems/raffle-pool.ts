import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "raffle-pool",
  title: "Raffle Pool",
  kind: "classic",
  difficulty: "medium",
  topics: ["design", "hashing"],
  intro:
    "A live raffle lets people join and leave right up to the moment a winner is drawn, and draws happen many times a minute. Everyone in the pool must have the same chance.",
  starter: `class RafflePool:
    def __init__(self):
        pass

    def join(self, name: str) -> bool:
        """Add name. False if it was already in."""
        pass

    def leave(self, name: str) -> bool:
        """Remove name. False if it wasn't in."""
        pass

    def draw(self):
        """Someone in the pool, each with the same chance, or None. They stay in."""
        pass
`,
  parts: [
    {
      title: "Join, leave, draw",
      prompt:
        "Implement RafflePool with join, leave and draw, each taking O(1) time on average. The random module is fine to use. The last test has 100,000 people in the pool, with 20,000 draws and 50,000 people leaving.",
      tests: [
        { name: "join and leave report changes", code: 'p = RafflePool()\nassert p.join("ana") == True\nassert p.join("ana") == False\nassert p.leave("ana") == True\nassert p.leave("ana") == False' },
        { name: "empty pool", code: "assert RafflePool().draw() == None" },
        { name: "draws come from the pool", code: 'p = RafflePool()\nfor name in ["a", "b", "c", "d"]:\n    p.join(name)\np.leave("b")\nassert {p.draw() for _ in range(400)} == {"a", "c", "d"}' },
        { name: "leaving the last spot", code: 'p = RafflePool()\np.join("a")\np.join("b")\np.leave("b")\nassert p.draw() == "a"\np.leave("a")\nassert p.draw() == None' },
        { name: "coming back", code: 'p = RafflePool()\np.join("a")\np.join("b")\np.leave("a")\nassert p.join("a") == True\nassert p.leave("b") == True\nassert p.draw() == "a"' },
        { name: "same chance for everyone", code: 'p = RafflePool()\nfor name in "abcde":\n    p.join(name)\np.leave("a")\np.leave("c")\ncounts = {}\nfor _ in range(9000):\n    w = p.draw()\n    counts[w] = counts.get(w, 0) + 1\nassert sorted(counts) == ["b", "d", "e"]\nassert min(counts.values()) > 2500' },
        { name: "100,000 people", code: "p = RafflePool()\nfor i in range(100000):\n    p.join(i)\nfor _ in range(20000):\n    p.draw()\nfor i in range(50000):\n    p.leave(i)\nassert p.draw() >= 50000" },
      ],
      hints: [
        "Which of the three operations is hard with a list, and which is hard with a set?",
        "A list gives you a fair draw by position, and a dictionary finds a name at once. Keep both, with the dictionary holding each name's position in the list.",
        "Leave is the hard one: taking a name out of the middle of a list moves everyone after it. Which spot in a list is cheap to remove?",
        "When you move the last name into the gap, update its position in the dictionary as well. Check the case where the person leaving is already last.",
      ],
    },
  ],
};
