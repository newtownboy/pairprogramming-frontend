# 이미 때를 놓친 손님을 빼지 않고 셈
from heapq import heappop, heappush


def solution(cups, guests):
    wants = sorted((low + time, high + time) for time, low, high in guests)
    ends = []
    i = served = 0
    for cup in sorted(cups):
        while i < len(wants) and wants[i][0] <= cup:
            heappush(ends, wants[i][1])
            i += 1
        if ends:
            heappop(ends)
            served += 1
    return served
