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
            # 취소한 주문은 힙에서 바로 뺄 수 없어 맨 위로 올라왔을 때 버린다
            while waiting and waiting[0][1] in canceled:
                heappop(waiting)
            if waiting:
                top, order = heappop(waiting)
                history.append((2, -top, order))
                taken.append(order)
            else:
                taken.append(0)
        elif history:
            done, top, order = history.pop()
            if done == 1:
                canceled.add(order)
            else:
                heappush(waiting, (-top, order))
    return taken
