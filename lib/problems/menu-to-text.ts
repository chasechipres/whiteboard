import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "menu-to-text",
  title: "Menu to Text and Back",
  kind: "classic",
  difficulty: "hard",
  topics: ["trees", "parsing", "strings"],
  intro:
    "An app's menu is a tree: every item has a label and a list of items under it. The settings service can only store plain text, so the menu has to be turned into a string and rebuilt later, exactly as it was.",
  starter: `# A menu item is a list: [label, [item, item, ...]]

def save_menu(menu: list) -> str:
    """Turn a menu into text."""
    pass


def load_menu(text: str) -> list:
    """Rebuild the menu that save_menu turned into text."""
    pass
`,
  parts: [
    {
      title: "There and back",
      prompt:
        "Implement save_menu(menu) and load_menu(text) so that load_menu(save_menu(menu)) == menu. The format is up to you. Labels can hold any characters, including brackets, commas, quotes and line breaks, and can be empty. Design the format yourself: no json, pickle, repr or eval.",
      tests: [
        { name: "saves to text", code: 'assert type(save_menu(["File", []])) == str' },
        { name: "one item", code: 'menu = ["File", []]\nassert load_menu(save_menu(menu)) == menu' },
        { name: "nested items keep their order", code: 'menu = ["App", [["File", [["New", []], ["Open", [["Recent", []]]]]], ["Edit", []], ["Help", [["About", []]]]]]\nassert load_menu(save_menu(menu)) == menu' },
        { name: "labels full of punctuation", code: 'menu = ["a,b[c]", [["(1:2)", []], ["\\"quoted\\"\\n\\\\", [["3:x", []]]], ["12", []]]]\nassert load_menu(save_menu(menu)) == menu' },
        { name: "empty labels", code: 'menu = ["", [["", []], ["", [["", []]]]]]\nassert load_menu(save_menu(menu)) == menu' },
        { name: "shape matters, not just labels", code: 'assert save_menu(["a", [["b", [["c", []]]]]]) != save_menu(["a", [["b", []], ["c", []]]])' },
        { name: "20,000 items", code: 'menu = ["root", [[f"item {i}", [["x", []]]] for i in range(10000)]]\nassert load_menu(save_menu(menu)) == menu' },
      ],
      hints: [
        "While reading the text back, how will you know where a label stops, if a label can contain any character at all?",
        "Write a label's length before the label, so its content never matters. Write how many items follow under it, and the tree's shape is saved too.",
        "Get one item without children working both ways first: what do you write so the reader knows how many characters to take? Then ask how the reader would know that children follow.",
        "The reader needs one position that keeps moving forward through all the nested calls. Cutting the front off the string for every item copies it each time, which is too slow for the big menu.",
      ],
    },
  ],
};
