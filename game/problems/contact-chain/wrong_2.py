from collections import deque


def solution(n, links, starts, k):
    friends = [[] for _ in range(n + 1)]
    for a, b in links:
        friends[a].append(b)
        friends[b].append(a)
    total = 0
    for start in starts:
        day = {start: 0}
        queue = deque([start])
        while queue:
            person = queue.popleft()
            if day[person] == k:
                continue
            for friend in friends[person]:
                if friend not in day:
                    day[friend] = day[person] + 1
                    queue.append(friend)
        total += len(day)
    return total
