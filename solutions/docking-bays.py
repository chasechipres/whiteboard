import heapq


def bays_needed(visits):
    leaving = []
    for arrive, leave in sorted(visits):
        if leaving and leaving[0] <= arrive:
            heapq.heapreplace(leaving, leave)
        else:
            heapq.heappush(leaving, leave)
    return len(leaving)
