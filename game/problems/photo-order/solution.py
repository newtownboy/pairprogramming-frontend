import heapq


def solution(orders, closed):
    orders = sorted(orders, reverse=True)
    closed = set(closed)
    pays = []
    total = 0
    i = 0
    for today in range(orders[0][0], 0, -1):
        while i < len(orders) and orders[i][0] >= today:
            heapq.heappush(pays, -orders[i][1])
            i += 1
        if pays and today not in closed:
            total -= heapq.heappop(pays)
    return total
