def solution(orders, closed):
    closed = set(closed)
    today = 1
    total = 0
    for day, pay in sorted(orders, key=lambda order: (order[0], -order[1])):
        while today in closed:
            today += 1
        if today <= day:
            total += pay
            today += 1
    return total
