# 기록마다 모든 메뉴를 다시 훑는다
def solution(tags):
    chosen = {}
    count = {}
    answer = []
    for person, menu in tags:
        if person in chosen:
            count[chosen[person]] -= 1
        chosen[person] = menu
        count[menu] = count.get(menu, 0) + 1
        numbers = list(count.values())
        answer.append(numbers.count(max(numbers)))
    return answer
