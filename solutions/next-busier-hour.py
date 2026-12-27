def hours_until_busier(load):
    result = [0] * len(load)
    waiting = []
    for hour, now in enumerate(load):
        while waiting and load[waiting[-1]] < now:
            earlier = waiting.pop()
            result[earlier] = hour - earlier
        waiting.append(hour)
    return result
