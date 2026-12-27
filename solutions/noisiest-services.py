import heapq
from collections import Counter


def noisiest(alerts, k):
    counts = Counter(alerts)
    return heapq.nsmallest(k, counts, key=lambda name: (-counts[name], name))
