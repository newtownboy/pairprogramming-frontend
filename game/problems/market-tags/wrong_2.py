from heapq import heappop, heappush


def solution(events):
    heap, tags = [], {}
    answer = []
    for kind, item, price in events:
        if kind == 1:
            if item not in tags or price < tags[item]:
                tags[item] = price
                heappush(heap, (price, item))
        elif kind == 2:
            tags.pop(item, None)
        else:
            sold = 0
            while heap and not sold:
                price, item = heappop(heap)
                if tags.get(item) == price:
                    del tags[item]
                    sold = item
            answer.append(sold)
    return answer
