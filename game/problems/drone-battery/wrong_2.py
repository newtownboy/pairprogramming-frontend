def solution(views, k):
    best = {k: 0}
    for view in views:
        after = {}
        for battery, total in best.items():
            if battery > 0:
                after[battery - 1] = max(after.get(battery - 1, 0), total + view)
            after[battery + 2] = max(after.get(battery + 2, 0), total)
        best = after
    return max(best.values())
