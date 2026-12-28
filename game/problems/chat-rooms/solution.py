from collections import deque


def solution(n, rooms, needs, starts):
    joined = [[] for _ in range(n + 1)]
    for i, room in enumerate(rooms):
        for person in room:
            joined[person].append(i)
    day = [-1] * (n + 1)
    for person in starts:
        day[person] = 0
    line = deque(starts)
    knows = [0] * len(rooms)
    count = last = 0
    while line:
        person = line.popleft()
        count += 1
        last = day[person]
        for i in joined[person]:
            knows[i] += 1
            if knows[i] == needs[i]:
                for other in rooms[i]:
                    if day[other] < 0:
                        day[other] = last + 1
                        line.append(other)
    return [count, last]
