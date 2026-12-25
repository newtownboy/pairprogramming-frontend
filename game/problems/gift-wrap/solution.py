import heapq


def solution(gifts, boxes):
    boxes = sorted(boxes, reverse=True)
    prices = []
    total = 0
    i = 0
    for gift in sorted(gifts, reverse=True):
        while i < len(boxes) and boxes[i][0] >= gift:
            heapq.heappush(prices, boxes[i][1])
            i += 1
        if not prices:
            return -1
        total += heapq.heappop(prices)
    return total
