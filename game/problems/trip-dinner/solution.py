def solution(menus, budget):
    none = -1
    # best[m]: 정확히 m을 썼을 때 가장 큰 만족도
    best = [0] + [none] * budget
    for menu in menus:
        after = [none] * (budget + 1)
        for spent, total in enumerate(best):
            if total == none:
                continue
            for price, score in menu:
                if spent + price <= budget and total + score > after[spent + price]:
                    after[spent + price] = total + score
        best = after
    return max(best)
