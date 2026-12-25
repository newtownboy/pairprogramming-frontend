def solution(gifts, boxes):
    boxes = sorted(boxes)
    total = 0
    i = 0
    for gift in sorted(gifts):
        while i < len(boxes) and boxes[i][0] < gift:
            i += 1
        if i == len(boxes):
            return -1
        total += boxes[i][1]
        i += 1
    return total
