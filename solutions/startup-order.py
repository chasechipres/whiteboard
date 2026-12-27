import heapq


def startup_order(needs):
    waiting = {name: 0 for name in needs}
    unlocks = {}
    for name, before in needs.items():
        for other in set(before):
            waiting.setdefault(other, 0)
            waiting[name] += 1
            unlocks.setdefault(other, []).append(name)
    ready = [name for name, count in waiting.items() if count == 0]
    heapq.heapify(ready)
    order = []
    while ready:
        name = heapq.heappop(ready)
        order.append(name)
        for other in unlocks.get(name, []):
            waiting[other] -= 1
            if waiting[other] == 0:
                heapq.heappush(ready, other)
    return order if len(order) == len(waiting) else []
