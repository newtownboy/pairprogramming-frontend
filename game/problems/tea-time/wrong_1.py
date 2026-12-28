# 끝나는 온도가 아니라 시작하는 온도로 줄을 세워 고름
def solution(cups, guests):
    cups = sorted(cups)
    i = served = 0
    for low, high in sorted((low + time, high + time) for time, low, high in guests):
        while i < len(cups) and cups[i] < low:
            i += 1
        if i < len(cups) and cups[i] <= high:
            i += 1
            served += 1
    return served
