from heapq import heappop, heappush


def solution(events):
    heap, shown = [], set()
    answer = []
    for kind, item, price in events:
        if kind == 1:
            shown.add(item)
            heappush(heap, (price, item))
        elif kind == 2:
            shown.discard(item)
        else:
            sold = 0
            while heap and not sold:
                price, item = heappop(heap)
                if item in shown:
                    shown.remove(item)
                    sold = item
            answer.append(sold)
    return answer
