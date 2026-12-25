def solution(views, k):
    battery = k
    total = 0
    for view in views:
        if battery > 0:
            battery -= 1
            total += view
        else:
            battery = min(k, battery + 2)
    return total
