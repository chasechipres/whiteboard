import heapq


def first_events(feeds, n):
    done = object()
    heap = []
    if n <= 0:
        return []
    for i, feed in enumerate(feeds):
        event = next(feed, done)
        if event is not done:
            heapq.heappush(heap, (event, i))
    result = []
    while heap:
        event, i = heapq.heappop(heap)
        result.append(event)
        if len(result) == n:
            break
        following = next(feeds[i], done)
        if following is not done:
            heapq.heappush(heap, (following, i))
    return result
