from heapq import heappop, heappush


def solution(cups, guests):
    # 바라는 온도를 문을 열 때의 온도로 바꾼다
    wants = sorted((low + time, high + time) for time, low, high in guests)
    ends = []
    i = served = 0
    for cup in sorted(cups):
        while i < len(wants) and wants[i][0] <= cup:
            heappush(ends, wants[i][1])
            i += 1
        while ends and ends[0] < cup:
            heappop(ends)
        if ends:
            heappop(ends)
            served += 1
    return served
