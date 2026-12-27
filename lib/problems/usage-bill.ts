import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "usage-bill",
  title: "Usage Bill",
  kind: "multipart",
  difficulty: "medium",
  topics: ["parsing", "arrays", "design"],
  intro:
    "Build the billing step of a cloud service. It starts with one price per unit. Then sales invents volume pricing, and after that, fees. All money is in whole cents.",
  starter: `def total_bill(usage: list[tuple[str, int]], prices: dict) -> int:
    """Total in cents for a month of usage."""
    pass
`,
  parts: [
    {
      title: "Part 1: one price per unit",
      prompt:
        "total_bill(usage, prices) returns the total in cents. usage is a list of (product, units) lines, and a product can appear on several lines. prices maps each product to its price per unit in cents. If a line names a product that has no price, raise ValueError.",
      tests: [
        { name: "two products", code: 'assert total_bill([("storage", 3), ("calls", 100)], {"storage": 20, "calls": 1}) == 160' },
        { name: "several lines", code: 'assert total_bill([("calls", 5), ("storage", 1), ("calls", 7)], {"storage": 20, "calls": 2}) == 44' },
        { name: "no usage", code: 'assert total_bill([], {"calls": 1}) == 0\nassert total_bill([("calls", 0)], {"calls": 1}) == 0' },
        { name: "unknown product", code: 'try:\n    total_bill([("gpu", 1)], {"calls": 1})\n    raised = False\nexcept ValueError:\n    raised = True\nassert raised == True' },
      ],
      hints: [
        "What does one line of usage add to the bill, and what could go wrong when you look up its price?",
        "Look up each line's product in the price dictionary, and add units times price.",
        "Handle a single line completely, including a product that has no price. Would adding up units per product first make anything harder later?",
        "A missing key raises KeyError by itself, which isn't what was asked for. Check for it and raise ValueError.",
      ],
    },
    {
      title: "Part 2: volume pricing",
      prompt:
        'A price can now also be a list of tiers, like [{"up_to": 100, "unit": 5}, {"up_to": None, "unit": 3}]. Here the first 100 units cost 5 cents each and every unit after that costs 3. up_to counts from the first unit and goes up from tier to tier; None means no end and is always last. Add up a product\'s lines before you price it. Plain prices still work. Units can be in the trillions.',
      tests: [
        { name: "inside the first tier", code: 'p = {"calls": [{"up_to": 100, "unit": 5}, {"up_to": None, "unit": 3}]}\nassert total_bill([("calls", 40)], p) == 200' },
        { name: "exactly at the edge", code: 'p = {"calls": [{"up_to": 100, "unit": 5}, {"up_to": None, "unit": 3}]}\nassert total_bill([("calls", 100)], p) == 500\nassert total_bill([("calls", 101)], p) == 503' },
        { name: "across three tiers", code: 'p = {"calls": [{"up_to": 10, "unit": 9}, {"up_to": 30, "unit": 5}, {"up_to": None, "unit": 1}]}\nassert total_bill([("calls", 50)], p) == 210' },
        { name: "lines are added up first", code: 'p = {"calls": [{"up_to": 100, "unit": 5}, {"up_to": None, "unit": 3}], "storage": 20}\nassert total_bill([("calls", 60), ("storage", 1), ("calls", 60)], p) == 580' },
        { name: "trillions of units", code: 'p = {"calls": [{"up_to": 10, "unit": 2}, {"up_to": None, "unit": 1}]}\nassert total_bill([("calls", 10**12)], p) == 10**12 + 10' },
      ],
      hints: [
        "Of 50 units, how many fall in the second tier, and which two numbers tell you?",
        "Each tier covers the units between the previous tier's end and its own. Price that slice, then move on to the next tier.",
        "First get one total per product. Then, for one tier, work out where it starts, where it ends, and how many of the units are in between.",
        "Tier ends count from the first unit, so subtract the previous tier's end to get a tier's size. Stop when the units run out, so later tiers never get a negative count.",
      ],
    },
    {
      title: "Part 3: fees, and a bill people can read",
      prompt:
        'A tier can have "flat", a fee in cents that is charged once if at least one unit falls in that tier. "unit" can be left out, which means 0. Also add bill_lines(usage, prices): a list of (product, cents) sorted by product name, with one line for each product that has at least one unit. total_bill includes the fees.',
      tests: [
        { name: "a fee per tier reached", code: 'p = {"vm": [{"up_to": 10, "flat": 500}, {"up_to": None, "unit": 40, "flat": 100}]}\nassert total_bill([("vm", 1)], p) == 500\nassert total_bill([("vm", 10)], p) == 500\nassert total_bill([("vm", 12)], p) == 680' },
        { name: "no units, no fee", code: 'p = {"vm": [{"up_to": None, "flat": 500}]}\nassert total_bill([("vm", 0)], p) == 0' },
        { name: "readable lines", code: 'p = {"vm": [{"up_to": None, "unit": 2, "flat": 5}], "calls": 1, "disk": 3}\nassert bill_lines([("vm", 1), ("disk", 0), ("calls", 4), ("vm", 1)], p) == [("calls", 4), ("vm", 9)]' },
        { name: "free usage is still a line", code: 'assert bill_lines([("calls", 3)], {"calls": 0}) == [("calls", 0)]' },
        { name: "lines add up to the total", code: 'p = {"a": [{"up_to": 5, "unit": 7, "flat": 1}, {"up_to": None, "unit": 2, "flat": 3}], "b": 11}\nu = [("a", 4), ("b", 2), ("a", 9)]\nassert sum(cents for _, cents in bill_lines(u, p)) == total_bill(u, p)\nassert total_bill(u, p) == 77' },
        { name: "unknown product", code: 'try:\n    bill_lines([("gpu", 1)], {"calls": 1})\n    raised = False\nexcept ValueError:\n    raised = True\nassert raised == True' },
      ],
      hints: [
        "You already know how many units land in each tier. When exactly is its fee due?",
        "Move the pricing of one product into its own function. Then the total and the readable lines can both be built from it.",
        "Get bill_lines working first and look at what it returns. What would total_bill have left to do?",
        "With 10 units and a tier that ends at 10, the next tier has no units, so its fee isn't due. Read missing entries with a default of 0.",
      ],
    },
  ],
};
