def solution(orders, closed):
    left = [tuple(order) for order in orders]
    closed = set(closed)
    total = 0
    for today in range(1, max(day for day, _ in orders) + 1):
        if today in closed:
            continue
        best = None
        for order in left:
            if order[0] >= today and (best is None or order[1] > best[1]):
                best = order
        if best is not None:
            left.remove(best)
            total += best[1]
    return total
