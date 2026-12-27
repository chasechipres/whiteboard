import type { Problem } from "../types.ts";

const RAISES = `def refuses(action):
    try:
        action()
    except ValueError:
        return True
    return False
`;

export const problem: Problem = {
  id: "line-up-board",
  title: "Line-Up Board",
  kind: "multipart",
  difficulty: "medium",
  topics: ["design", "arrays"],
  intro:
    "Build the referee for a family of board games where you win by lining up your pieces. It starts on a small board, moves to boards far too big to search, and ends with players who want to take a move back.",
  starter: `class Board:
    def __init__(self, size: int):
        pass

    def place(self, row: int, col: int, player: str) -> bool:
        """Put a piece down. True if this move wins."""
        pass
`,
  parts: [
    {
      title: "Part 1: fill a line",
      prompt:
        "Board(size) is a square board with rows and columns from 0 to size - 1. place(row, col, player) puts down a piece and returns True if that player now fills a whole row, a whole column or one of the two long diagonals; otherwise it returns False. Raise ValueError if the spot is taken or off the board, and change nothing. There can be more than two players, and the board doesn't check whose turn it is.",
      tests: [
        { name: "a row", code: 'b = Board(3)\nassert [b.place(1, c, "x") for c in (0, 2, 1)] == [False, False, True]' },
        { name: "a column", code: 'b = Board(3)\nassert [b.place(r, 2, "o") for r in range(3)] == [False, False, True]' },
        { name: "both diagonals", code: 'b = Board(3)\nassert [b.place(i, i, "x") for i in range(3)] == [False, False, True]\nb = Board(3)\nassert [b.place(i, 2 - i, "x") for i in range(3)] == [False, False, True]' },
        { name: "mixed line doesn't win", code: 'b = Board(3)\nb.place(0, 0, "x")\nb.place(0, 1, "o")\nassert b.place(0, 2, "x") == False' },
        { name: "taken or off the board", code: RAISES + 'b = Board(2)\nb.place(0, 0, "x")\nassert refuses(lambda: b.place(0, 0, "o")) == True\nassert refuses(lambda: b.place(0, 2, "o")) == True\nassert refuses(lambda: b.place(-1, 0, "o")) == True\nassert b.place(0, 1, "x") == True' },
        { name: "one spot", code: 'assert Board(1).place(0, 0, "x") == True' },
      ],
      hints: [
        "After a move, which lines could it possibly have finished?",
        "Only the lines through the new piece matter: its row, its column, and a diagonal if it's on one. You can check those, or keep counts per player for each line.",
        "Refuse bad moves first, before anything is stored. Then, for the row alone, how would you know that the player now fills it?",
        "Python accepts -1 as an index and quietly uses the last row, so check the range yourself. A spot is on the second diagonal when row plus col is size - 1.",
      ],
    },
    {
      title: "Part 2: big boards, shorter lines",
      prompt:
        "The constructor becomes Board(size, need=None). A player wins with need or more of their pieces in an unbroken line in any direction: across, down or diagonal. need defaults to size, so Part 1 still works. The last test makes 20,000 moves on a board of 1,000,000 by 1,000,000, so you can't store every spot or look at the whole board.",
      tests: [
        { name: "four in a row, anywhere", code: 'b = Board(7, 4)\nassert [b.place(3, c, "x") for c in (2, 3, 5, 4)] == [False, False, False, True]' },
        { name: "short diagonals", code: 'b = Board(6, 3)\nassert [b.place(r, c, "x") for r, c in [(2, 0), (3, 1), (4, 2)]] == [False, False, True]\nb = Board(6, 3)\nassert [b.place(r, c, "x") for r, c in [(5, 3), (3, 5), (4, 4)]] == [False, False, True]' },
        { name: "a gap breaks the line", code: 'b = Board(7, 3)\nassert [b.place(0, c, "x") for c in (0, 1, 3)] == [False, False, False]' },
        { name: "someone else in between", code: 'b = Board(7, 3)\nb.place(0, 2, "o")\nassert [b.place(0, c, "x") for c in (1, 3, 4)] == [False, False, False]' },
        { name: "longer than needed", code: 'b = Board(7, 3)\nassert [b.place(c, 0, "x") for c in (0, 1, 3, 4, 2)] == [False, False, False, False, True]' },
        { name: "a million by a million", code: 'b = Board(10**6, 5)\nwins = 0\nfor i in range(20000):\n    wins += b.place(i * 49 % 10**6, i * 3, "x" if i % 2 else "o")\nassert wins == 0\nassert [b.place(999999, c, "x") for c in range(999995, 1000000)] == [False, False, False, False, True]' },
      ],
      hints: [
        "How far from the new piece do you ever have to look?",
        "Store only the pieces that are there, in a dictionary by position. From the new piece, count the same player's pieces outwards in each of four directions, both ways.",
        "Write a helper that counts how many of the player's pieces follow in one direction, starting next to the new one. How do two of those counts make up one line?",
        "Add the counts of both opposite ways, plus one for the new piece. Counting only one way misses a piece dropped into the middle of a line.",
      ],
    },
    {
      title: "Part 3: take it back",
      prompt:
        "Add undo(), which takes back the most recent move and returns (row, col, player), or None if there are no moves left. Add winner(), which returns the player who has won, or None. Once someone has won, place raises ValueError until the winning move is taken back. Both should be fast on the big board.",
      tests: [
        { name: "undo frees the spot", code: 'b = Board(3)\nb.place(0, 0, "x")\nassert b.undo() == (0, 0, "x")\nassert b.undo() == None\nassert b.place(0, 0, "o") == False' },
        { name: "winner", code: 'b = Board(2)\nassert b.winner() == None\nb.place(0, 0, "x")\nassert b.winner() == None\nb.place(1, 1, "x")\nassert b.winner() == "x"' },
        { name: "game over", code: RAISES + 'b = Board(2)\nb.place(0, 0, "x")\nb.place(0, 1, "x")\nassert refuses(lambda: b.place(1, 1, "o")) == True\nassert b.winner() == "x"' },
        { name: "undo the win", code: 'b = Board(3, 2)\nb.place(0, 0, "x")\nb.place(0, 1, "x")\nassert b.undo() == (0, 1, "x")\nassert b.winner() == None\nassert b.place(0, 1, "o") == False\nassert b.place(1, 0, "x") == True' },
        { name: "undo runs backwards", code: 'b = Board(4)\nfor c, p in [(0, "x"), (1, "o"), (2, "x")]:\n    b.place(0, c, p)\nassert [b.undo() for _ in range(4)] == [(0, 2, "x"), (0, 1, "o"), (0, 0, "x"), None]' },
        { name: "refused moves aren't undone", code: RAISES + 'b = Board(3)\nb.place(0, 0, "x")\nrefuses(lambda: b.place(0, 0, "o"))\nassert b.undo() == (0, 0, "x")' },
      ],
      hints: [
        "What does taking back a move have to change, and what's the least you need to have written down for it?",
        "Keep the moves on a stack. Undo pops one and frees its spot.",
        "Do undo first, for a game nobody has won. Then think about which move can be the winning one, given that no moves follow a win.",
        "The winning move is always the last one, so undoing it clears the winner. Record a move only after all the checks have passed.",
      ],
    },
  ],
};
