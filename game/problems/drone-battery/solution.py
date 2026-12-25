def solution(views, k):
    none = -1
    # best[b]: 배터리가 b칸 남았을 때 지금까지의 가장 큰 합
    best = [none] * k + [0]
    for view in views:
        after = [none] * (k + 1)
        for battery, total in enumerate(best):
            if total == none:
                continue
            if battery > 0:
                after[battery - 1] = max(after[battery - 1], total + view)
            charged = min(k, battery + 2)
            after[charged] = max(after[charged], total)
        best = after
    return max(best)
