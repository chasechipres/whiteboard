from collections import deque


def window_peaks(readings, size):
    line = deque()
    peaks = []
    for i, reading in enumerate(readings):
        while line and readings[line[-1]] <= reading:
            line.pop()
        line.append(i)
        if line[0] <= i - size:
            line.popleft()
        if i >= size - 1:
            peaks.append(readings[line[0]])
    return peaks
