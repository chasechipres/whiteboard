from collections import deque


def longest_run(links):
    if not links:
        return 0
    near = {}
    for a, b in links:
        near.setdefault(a, []).append(b)
        near.setdefault(b, []).append(a)

    def farthest(start):
        dist = {start: 0}
        queue = deque([start])
        while queue:
            here = queue.popleft()
            for other in near[here]:
                if other not in dist:
                    dist[other] = dist[here] + 1
                    queue.append(other)
        return here, dist[here]

    end, _ = farthest(links[0][0])
    return farthest(end)[1]
