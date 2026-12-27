def smallest_limit(sizes, nights):
    if not sizes:
        return 0

    def nights_needed(limit):
        used, tonight = 1, 0
        for size in sizes:
            if tonight + size > limit:
                used += 1
                tonight = 0
            tonight += size
        return used

    lo, hi = max(sizes), sum(sizes)
    while lo < hi:
        mid = (lo + hi) // 2
        if nights_needed(mid) <= nights:
            hi = mid
        else:
            lo = mid + 1
    return lo
