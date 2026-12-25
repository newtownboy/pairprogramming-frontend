# 선물마다 남은 상자를 처음부터 끝까지 본다
def solution(gifts, boxes):
    left = [tuple(box) for box in boxes]
    total = 0
    for gift in sorted(gifts, reverse=True):
        best = None
        for box in left:
            if box[0] >= gift and (best is None or box[1] < best[1]):
                best = box
        if best is None:
            return -1
        left.remove(best)
        total += best[1]
    return total
