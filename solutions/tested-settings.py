from collections import deque


def fewest_turns(start, goal, tested):
    if start == goal:
        return 0
    allowed = set(tested)
    if goal not in allowed:
        return -1
    by_pattern = {}
    for setup in allowed:
        for i in range(len(setup)):
            by_pattern.setdefault((i, setup[:i] + setup[i + 1 :]), []).append(setup)
    turns = {start: 0}
    queue = deque([start])
    while queue:
        here = queue.popleft()
        for i in range(len(here)):
            for other in by_pattern.pop((i, here[:i] + here[i + 1 :]), []):
                if other not in turns:
                    turns[other] = turns[here] + 1
                    if other == goal:
                        return turns[other]
                    queue.append(other)
    return -1
