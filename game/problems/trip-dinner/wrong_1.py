def solution(menus, budget):
    need = sum(min(price for price, _ in menu) for menu in menus)
    if need > budget:
        return -1
    total = 0
    for menu in menus:
        need -= min(price for price, _ in menu)
        score, price = max((score, -price) for price, score in menu if price + need <= budget)
        budget += price
        total += score
    return total
