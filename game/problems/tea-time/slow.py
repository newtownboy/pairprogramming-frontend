# 잔마다 모든 손님을 살펴 가장 먼저 놓칠 손님을 고른다
def solution(cups, guests):
    left = [(low + time, high + time) for time, low, high in guests]
    served = 0
    for cup in sorted(cups):
        best = -1
        for i, (low, high) in enumerate(left):
            if low <= cup <= high and (best < 0 or high < left[best][1]):
                best = i
        if best >= 0:
            left.pop(best)
            served += 1
    return served
