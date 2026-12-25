# 날마다 고를 수 있는 음식을 끝까지 다 골라 본다
def solution(menus, budget):
    def go(day, left):
        if day == len(menus):
            return 0
        best = -1
        for price, score in menus[day]:
            if price <= left:
                rest = go(day + 1, left - price)
                if rest != -1:
                    best = max(best, score + rest)
        return best

    return go(0, budget)
