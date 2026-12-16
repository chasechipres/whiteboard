def matching_orders(amounts, budget):
    first = {}
    for j, x in enumerate(amounts):
        need = budget - x
        if need in first:
            return [first[need], j]
        if x not in first:
            first[x] = j
    return []
