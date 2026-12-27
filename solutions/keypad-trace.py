def can_trace(pad, code):
    if not code:
        return True
    keys = {(r, c): ch for r, row in enumerate(pad) for c, ch in enumerate(row)}
    used = set()

    def spell(key, i):
        if keys.get(key) != code[i] or key in used:
            return False
        if i == len(code) - 1:
            return True
        used.add(key)
        r, c = key
        found = any(spell(k, i + 1) for k in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)))
        used.discard(key)
        return found

    return any(spell(key, 0) for key in keys)
