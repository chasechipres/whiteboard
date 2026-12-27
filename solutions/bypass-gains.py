def bypass_gains(gains):
    result = [1] * len(gains)
    before = 1
    for i, gain in enumerate(gains):
        result[i] = before
        before *= gain
    after = 1
    for i in range(len(gains) - 1, -1, -1):
        result[i] *= after
        after *= gains[i]
    return result
