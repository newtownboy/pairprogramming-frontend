def solution(kids):
    first = {0: 0}
    best = [0, 0]
    total = 0
    for count, kid in enumerate(kids, 1):
        total += kid
        if total not in first:
            first[total] = count
        elif count - first[total] > best[1]:
            best = [first[total] + 1, count - first[total]]
    return best
