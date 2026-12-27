from bisect import bisect_right


def best_income(requests):
    ordered = sorted(requests, key=lambda r: r[1])
    ends = [r[1] for r in ordered]
    best = [0]
    for i, (start, _, fee) in enumerate(ordered):
        free_from = bisect_right(ends, start, 0, i)
        best.append(max(best[i], best[free_from] + fee))
    return best[-1]
