# 전에 붙인 이름표를 떼지 않고 새로 붙임
from collections import defaultdict


def solution(tags):
    count = defaultdict(int)
    menus = defaultdict(int)
    most = 0
    answer = []
    for person, menu in tags:
        menus[count[menu]] -= 1
        count[menu] += 1
        menus[count[menu]] += 1
        most = max(most, count[menu])
        answer.append(menus[most])
    return answer
