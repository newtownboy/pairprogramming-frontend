from heapq import heappop, heappush


def solution(buttons):
    waiting, canceled = [], set()
    history = []
    taken = []
    number = 0
    for kind, urgency in buttons:
        if kind == 1:
            number += 1
            heappush(waiting, (-urgency, number))
            history.append((1, urgency, number))
        elif kind == 2:
            while waiting and waiting[0][1] in canceled:
                heappop(waiting)
            top, order = heappop(waiting) if waiting else (0, 0)
            history.append((2, -top, order))
            taken.append(order)
        elif history:
            done, top, order = history.pop()
            if done == 1:
                canceled.add(order)
            elif order:
                heappush(waiting, (-top, order))
    return taken
