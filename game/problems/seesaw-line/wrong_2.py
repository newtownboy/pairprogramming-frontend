def solution(kids):
    last = {0: 0}
    best = [0, 0]
    total = 0
    for count, kid in enumerate(kids, 1):
        total += kid
        if total in last and count - last[total] > best[1]:
            best = [last[total] + 1, count - last[total]]
        last[total] = count
    return best
