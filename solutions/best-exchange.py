def best_rate(offers, start, goal):
    best = {start: 1.0}
    currencies = {name for a, b, _ in offers for name in (a, b)}
    for _ in range(len(currencies)):
        improved = False
        for a, b, rate in offers:
            if a in best and best[a] * rate > best.get(b, 0.0) + 1e-12:
                best[b] = best[a] * rate
                improved = True
        if not improved:
            break
    return 1.0 if start == goal else best.get(goal, 0.0)
