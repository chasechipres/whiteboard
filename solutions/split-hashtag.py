def fewest_words(tag, words):
    lengths = sorted({len(w) for w in words if w})
    known = set(words)
    best = [0] + [None] * len(tag)
    for end in range(1, len(tag) + 1):
        for size in lengths:
            if size > end:
                break
            before = best[end - size]
            if before is not None and tag[end - size : end] in known:
                if best[end] is None or before + 1 < best[end]:
                    best[end] = before + 1
    return -1 if best[-1] is None else best[-1]
