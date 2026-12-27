def find_entry(log, seq):
    lo, hi = 0, len(log) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if log[mid] == seq:
            return mid
        if log[lo] <= log[mid]:
            if log[lo] <= seq < log[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        elif log[mid] < seq <= log[hi]:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
