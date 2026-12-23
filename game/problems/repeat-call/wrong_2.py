def solution(times, callers, t):
    last = {}
    count = 0
    for time, caller in zip(times, callers):
        if caller in last and time - last[caller] <= t:
            count += 1
        else:
            last[caller] = time
    return count
