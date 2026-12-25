def solution(fridges):
    order = sorted(fridges, key=lambda f: f[1] / f[0], reverse=True)
    now = 0
    total = 0
    for minutes, loss in order:
        now += minutes
        total += now * loss
    return total
