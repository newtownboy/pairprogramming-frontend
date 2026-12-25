def solution(menus, budget):
    best = [0] * (budget + 1)
    for menu in menus:
        for money in range(budget, 0, -1):
            for price, score in menu:
                if price <= money:
                    best[money] = max(best[money], best[money - price] + score)
    return best[budget]
