def price_product(units, price):
    if isinstance(price, int):
        return units * price
    cents = start = 0
    for tier in price:
        end = units if tier["up_to"] is None else min(units, tier["up_to"])
        if end <= start:
            break
        cents += (end - start) * tier.get("unit", 0) + tier.get("flat", 0)
        start = end
    return cents


def bill_lines(usage, prices):
    totals = {}
    for product, units in usage:
        if product not in prices:
            raise ValueError(f"no price for {product}")
        totals[product] = totals.get(product, 0) + units
    return [(p, price_product(units, prices[p])) for p, units in sorted(totals.items()) if units > 0]


def total_bill(usage, prices):
    return sum(cents for _, cents in bill_lines(usage, prices))
