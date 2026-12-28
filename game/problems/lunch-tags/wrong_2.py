# 가장 많은 이름표 수가 줄어드는 때를 빠뜨림
from collections import defaultdict


def solution(tags):
    chosen = {}
    count = defaultdict(int)
    menus = defaultdict(int)
    most = 0
    answer = []
    for person, menu in tags:
        if person in chosen:
            old = chosen[person]
            menus[count[old]] -= 1
            count[old] -= 1
            menus[count[old]] += 1
        chosen[person] = menu
        menus[count[menu]] -= 1
        count[menu] += 1
        menus[count[menu]] += 1
        most = max(most, count[menu])
        answer.append(menus[most])
    return answer
