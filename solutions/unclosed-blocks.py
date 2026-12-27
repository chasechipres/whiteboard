def first_problem(template):
    closes = {")": "(", "]": "[", "}": "{"}
    still_open = []
    for i, ch in enumerate(template):
        if ch in "([{":
            still_open.append((ch, i))
        elif ch in closes:
            if not still_open or still_open[-1][0] != closes[ch]:
                return i
            still_open.pop()
    return still_open[0][1] if still_open else -1
