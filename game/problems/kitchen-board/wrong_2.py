from heapq import heappop, heappush


def solution(buttons):
    waiting, gone = [], set()
    orders = []
    taken = []
    number = 0
    for kind, urgency in buttons:
        if kind == 1:
            number += 1
            heappush(waiting, (-urgency, number))
            orders.append(number)
        elif kind == 2:
            while waiting and waiting[0][1] in gone:
                heappop(waiting)
            taken.append(heappop(waiting)[1] if waiting else 0)
        elif orders:
            gone.add(orders.pop())
    return taken
