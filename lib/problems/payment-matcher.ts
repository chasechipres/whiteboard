import type { Problem } from "../types.ts";

const SETUP = `def inv(id, customer, amount, due):
    return {"id": id, "customer": customer, "amount": amount, "due": due}
def paid(customer, amount, note=""):
    return {"customer": customer, "amount": amount, "note": note}
`;

export const problem: Problem = {
  id: "payment-matcher",
  title: "Payment Matcher",
  kind: "multipart",
  difficulty: "medium",
  topics: ["parsing", "hashing", "design"],
  intro:
    "Build the tool that works out which invoice each bank payment was for. People write invoice numbers in the note if you're lucky, forget them if you're not, and sometimes just send a round amount.",
  starter: `class PaymentMatcher:
    def __init__(self, invoices: list[dict]):
        """Each invoice has id, customer, amount (cents) and due (like "2026-03-31")."""
        pass

    def pay(self, payment: dict) -> None:
        """A payment has customer, amount (cents) and note."""
        pass

    def owed(self, invoice_id: str) -> int:
        pass
`,
  parts: [
    {
      title: "Part 1: the note says which",
      prompt:
        'pay(payment) takes the amount off the invoice named in the note, and owed(id) returns what\'s still to be paid. The id can be anywhere in the note, like "for INV-7, thanks!". It only counts as a whole: INV-7 isn\'t named by INV-70 or by XINV-7. Ids are made of letters, digits and hyphens. In this part every note names exactly one known invoice, and nobody overpays. The last test has 20,000 invoices and as many payments.',
      tests: [
        { name: "part of an invoice", code: SETUP + 'm = PaymentMatcher([inv("INV-7", "ana", 500, "2026-01-31")])\nassert m.owed("INV-7") == 500\nm.pay(paid("ana", 200, "INV-7"))\nassert m.owed("INV-7") == 300' },
        { name: "id inside a sentence", code: SETUP + 'm = PaymentMatcher([inv("INV-7", "ana", 500, "2026-01-31")])\nm.pay(paid("ana", 100, "for INV-7, thanks!"))\nm.pay(paid("ana", 100, "(INV-7)"))\nassert m.owed("INV-7") == 300' },
        { name: "ids that start the same", code: SETUP + 'm = PaymentMatcher([inv("INV-7", "ana", 500, "2026-01-31"), inv("INV-70", "bo", 900, "2026-01-31")])\nm.pay(paid("bo", 400, "paying INV-70."))\nassert m.owed("INV-7") == 500\nassert m.owed("INV-70") == 500' },
        { name: "other words with hyphens", code: SETUP + 'm = PaymentMatcher([inv("A-1", "ana", 50, "2026-01-31")])\nm.pay(paid("ana", 50, "re-sent: x-A-1 was wrong, A-1 is right"))\nassert m.owed("A-1") == 0' },
        { name: "20,000 invoices", code: SETUP + 'm = PaymentMatcher([inv(f"N{i}", "ana", 10, "2026-01-31") for i in range(20000)])\nfor i in range(20000):\n    m.pay(paid("ana", 10, f"payment for invoice N{i} from ana"))\nassert sum(m.owed(f"N{i}") for i in range(20000)) == 0' },
      ],
      hints: [
        "Rather than looking for each invoice in the note, what could you look for in the note first?",
        "Cut the note into pieces that could be ids, and look each piece up in a dictionary of invoices.",
        "Write a small function that turns a note into its possible ids, and try it on the notes in the tests. Which characters keep a piece going?",
        "Checking whether the id is somewhere in the note finds INV-7 inside INV-70, and is slow for many invoices. Split on everything that isn't a letter, digit or hyphen.",
      ],
    },
    {
      title: "Part 2: only the amount to go on",
      prompt:
        "If the note names no known invoice, look at that customer's open invoices (the ones with something still owed) for one that owes exactly the payment's amount, and pay that. If several do, take the one with the earliest due date, then the smallest id. If none does, keep the payment aside: unmatched() returns those payments in the order they came. Tests keep each customer to a few open invoices.",
      tests: [
        { name: "exact amount", code: SETUP + 'm = PaymentMatcher([inv("A", "ana", 500, "2026-01-31"), inv("B", "ana", 300, "2026-02-28")])\nm.pay(paid("ana", 300, "february"))\nassert m.owed("B") == 0 and m.owed("A") == 500' },
        { name: "earliest due first", code: SETUP + 'm = PaymentMatcher([inv("A", "ana", 300, "2026-10-01"), inv("C", "ana", 300, "2026-09-30"), inv("B", "ana", 300, "2026-09-30")])\nm.pay(paid("ana", 300))\nassert [m.owed(i) for i in "ABC"] == [300, 0, 300]\nm.pay(paid("ana", 300))\nassert [m.owed(i) for i in "ABC"] == [300, 0, 0]' },
        { name: "someone else's invoice", code: SETUP + 'm = PaymentMatcher([inv("A", "ana", 300, "2026-01-31")])\np = paid("bo", 300, "rent")\nm.pay(p)\nassert m.owed("A") == 300\nassert m.unmatched() == [p]' },
        { name: "what's owed, not the original amount", code: SETUP + 'm = PaymentMatcher([inv("A", "ana", 500, "2026-01-31")])\nm.pay(paid("ana", 200, "A"))\nm.pay(paid("ana", 300, "the rest"))\nassert m.owed("A") == 0\nassert m.unmatched() == []' },
        { name: "kept in order", code: SETUP + 'm = PaymentMatcher([inv("A", "ana", 500, "2026-01-31")])\na, b = paid("ana", 1, "x"), paid("ana", 2, "Z-9")\nm.pay(a)\nm.pay(b)\nassert m.unmatched() == [a, b]' },
      ],
      hints: [
        "Which invoices are even worth comparing with this payment?",
        "Group invoices by customer. Among that customer's open ones that owe exactly this amount, pick the smallest by due date and then id.",
        "Write the search for one payment as its own step that gives back an invoice or nothing. What decides between two that both fit?",
        "Dates written year first sort correctly as plain text. Compare with what's still owed, so a part-paid invoice can match its remainder and a closed one never matches.",
      ],
    },
    {
      title: "Part 3: put the rest to use",
      prompt:
        "Two changes. If a named invoice is overpaid, it's closed and the extra becomes credit for the payment's customer. And settle() clears the pile: every unmatched payment becomes credit for its customer, then each customer's credit pays their open invoices, earliest due first and then by id, paying the last one in part if needed. After settle(), unmatched() is empty. credit(customer) returns what a customer has left, 0 for someone unknown.",
      tests: [
        { name: "overpaid", code: SETUP + 'm = PaymentMatcher([inv("A", "ana", 500, "2026-01-31")])\nm.pay(paid("ana", 650, "A"))\nassert m.owed("A") == 0\nassert m.credit("ana") == 150\nassert m.credit("nobody") == 0' },
        { name: "one payment, several invoices", code: SETUP + 'm = PaymentMatcher([inv("A", "ana", 500, "2026-03-31"), inv("B", "ana", 300, "2026-01-31"), inv("C", "ana", 400, "2026-02-28")])\nm.pay(paid("ana", 1000, "all of it"))\nassert m.owed("B") == 300\nm.settle()\nassert [m.owed(i) for i in "ABC"] == [200, 0, 0]\nassert m.credit("ana") == 0\nassert m.unmatched() == []' },
        { name: "something left over", code: SETUP + 'm = PaymentMatcher([inv("A", "ana", 100, "2026-01-31")])\nm.pay(paid("ana", 70))\nm.pay(paid("ana", 80))\nm.settle()\nassert m.owed("A") == 0\nassert m.credit("ana") == 50' },
        { name: "customers stay apart", code: SETUP + 'm = PaymentMatcher([inv("A", "ana", 100, "2026-01-31"), inv("B", "bo", 100, "2026-01-31")])\nm.pay(paid("ana", 150))\nm.settle()\nassert m.owed("A") == 0 and m.owed("B") == 100\nassert m.credit("ana") == 50 and m.credit("bo") == 0' },
        { name: "extra from an overpayment is used too", code: SETUP + 'm = PaymentMatcher([inv("A", "ana", 100, "2026-01-31"), inv("B", "ana", 100, "2026-02-28")])\nm.pay(paid("ana", 130, "A"))\nassert m.owed("B") == 100\nm.settle()\nassert m.owed("B") == 70\nassert m.credit("ana") == 0' },
        { name: "settling twice changes nothing", code: SETUP + 'm = PaymentMatcher([inv("A", "ana", 100, "2026-01-31")])\nm.pay(paid("ana", 30))\nm.settle()\nm.settle()\nassert m.owed("A") == 70' },
      ],
      hints: [
        "Overpayments and unmatched payments end up in the same place. What would that place look like?",
        "Keep a credit balance per customer. Everything extra flows into it, and settling only ever spends from it.",
        "Start with the overpayment, since it only touches pay. Then list what settle has to do to the pile before it can pay any invoice.",
        "For each open invoice, pay the smaller of the credit left and what's owed, and take it off both. Turn the pile into credit only once, or settling twice pays twice.",
      ],
    },
  ],
};
