# 가져갈 때마다 기다리는 주문을 모두 살핀다
def solution(buttons):
    waiting = {}
    history = []
    taken = []
    number = 0
    for kind, urgency in buttons:
        if kind == 1:
            number += 1
            waiting[number] = urgency
            history.append((1, urgency, number))
        elif kind == 2:
            best = 0
            for order in waiting:
                if not best or (-waiting[order], order) < (-waiting[best], best):
                    best = order
            if best:
                history.append((2, waiting.pop(best), best))
            taken.append(best)
        elif history:
            done, top, order = history.pop()
            if done == 1:
                del waiting[order]
            else:
                waiting[order] = top
    return taken
