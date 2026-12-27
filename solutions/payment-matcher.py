import re


class PaymentMatcher:
    def __init__(self, invoices):
        self.left = {}
        self.by_customer = {}
        self.pile = []
        self.credits = {}
        for invoice in sorted(invoices, key=lambda i: (i["due"], i["id"])):
            self.left[invoice["id"]] = invoice["amount"]
            self.by_customer.setdefault(invoice["customer"], []).append(invoice["id"])

    def _find(self, payment):
        for word in re.findall(r"[A-Za-z0-9-]+", payment["note"]):
            if word in self.left:
                return word
        for id in self.by_customer.get(payment["customer"], []):
            if self.left[id] and self.left[id] == payment["amount"]:
                return id
        return None

    def pay(self, payment):
        id = self._find(payment)
        if id is None:
            self.pile.append(payment)
            return
        used = min(self.left[id], payment["amount"])
        self.left[id] -= used
        self._add_credit(payment["customer"], payment["amount"] - used)

    def _add_credit(self, customer, amount):
        self.credits[customer] = self.credits.get(customer, 0) + amount

    def owed(self, invoice_id):
        return self.left[invoice_id]

    def unmatched(self):
        return list(self.pile)

    def credit(self, customer):
        return self.credits.get(customer, 0)

    def settle(self):
        for payment in self.pile:
            self._add_credit(payment["customer"], payment["amount"])
        self.pile = []
        for customer in self.credits:
            for id in self.by_customer.get(customer, []):
                used = min(self.credits[customer], self.left[id])
                self.left[id] -= used
                self.credits[customer] -= used
