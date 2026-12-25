def solution(gifts, boxes):
    left = [tuple(box) for box in boxes]
    total = 0
    for gift in sorted(gifts):
        best = None
        for box in left:
            if box[0] >= gift and (best is None or box[1] < best[1]):
                best = box
        if best is None:
            return -1
        left.remove(best)
        total += best[1]
    return total
