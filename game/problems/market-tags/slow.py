# 손님마다 진열대의 모든 물건을 살핀다
def solution(events):
    tags = {}
    answer = []
    for kind, item, price in events:
        if kind == 1:
            tags[item] = price
        elif kind == 2:
            tags.pop(item, None)
        elif not tags:
            answer.append(0)
        else:
            best = 0
            for name in tags:
                if not best or (tags[name], name) < (tags[best], best):
                    best = name
            del tags[best]
            answer.append(best)
    return answer
