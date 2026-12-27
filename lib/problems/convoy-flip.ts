import type { Problem } from "../types.ts";

const HELPERS = `def line_up(ids):
    first = None
    for i in reversed(ids):
        first = Truck(i, first)
    return first
def ids_of(truck):
    out = []
    while truck is not None and len(out) < 5000:
        out.append(truck.id)
        truck = truck.next
    return out
`;

export const problem: Problem = {
  id: "convoy-flip",
  title: "Flip the Convoy",
  kind: "classic",
  difficulty: "hard",
  topics: ["linked lists"],
  intro:
    "Trucks drive in a line, and each one only knows the truck behind it. At a checkpoint the line is split into squads of the same size, and every full squad turns around so that its last truck leads.",
  starter: `class Truck:
    def __init__(self, id, next=None):
        self.id = id
        self.next = next  # the truck behind this one


def flip_squads(first, size: int):
    """Turn around every full squad and return the new first truck."""
    pass
`,
  parts: [
    {
      title: "Turn the squads around",
      prompt:
        "Implement flip_squads(first, size). first is a Truck, or None for an empty road, and size is at least 1. Squads are counted from the front. If the last squad isn't full, it stays in its order. Relink the trucks you were given: don't make new ones or change their ids. The last test has 1,200 squads, too many for one nested call each.",
      tests: [
        { name: "two trucks", code: "assert flip_squads(Truck(7, Truck(3)), 2).id == 3" },
        { name: "squads of two", code: HELPERS + "assert ids_of(flip_squads(line_up([7, 3, 9, 5, 8, 6]), 2)) == [3, 7, 5, 9, 6, 8]" },
        { name: "short last squad stays", code: HELPERS + "assert ids_of(flip_squads(line_up([8, 4, 6, 9, 2, 7, 5, 1]), 3)) == [6, 4, 8, 7, 2, 9, 5, 1]" },
        { name: "whole line is one squad", code: HELPERS + "assert ids_of(flip_squads(line_up([1, 2, 3]), 3)) == [3, 2, 1]" },
        { name: "squad bigger than the line", code: HELPERS + "assert ids_of(flip_squads(line_up([1, 2]), 5)) == [1, 2]" },
        { name: "squads of one", code: HELPERS + "assert ids_of(flip_squads(line_up([1, 2, 3]), 1)) == [1, 2, 3]" },
        { name: "empty road", code: "assert flip_squads(None, 2) is None\nassert flip_squads(Truck(1), 2).id == 1" },
        { name: "same trucks, relinked", code: HELPERS + "a = line_up([1, 2, 3])\nb, c = a.next, a.next.next\nfront = flip_squads(a, 2)\nassert front is b and b.next is a and a.next is c and c.next is None" },
        { name: "1,200 squads", code: HELPERS + "assert ids_of(flip_squads(line_up(range(1200)), 1)) == list(range(1200))\nassert ids_of(flip_squads(line_up(range(1200)), 1200)) == list(range(1199, -1, -1))" },
      ],
      hints: [
        "Before you turn a squad around, how do you find out that it's full?",
        "Reversing part of a linked list means pointing each truck at the one before it. The care goes into joining each flipped squad to what comes before and after.",
        "Write a step that only looks ahead: from the truck before a squad, is there a full squad behind it? What must you hold on to before you change any link?",
        "After a flip, the squad's old first truck is its last, and it must point at the next squad. A stand-in truck in front of the line saves a special case for the first squad.",
      ],
    },
  ],
};
