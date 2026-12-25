# 날마다 찍는 경우와 충전하는 경우를 끝까지 다 해 본다
def solution(views, k):
    def go(day, battery):
        if day == len(views):
            return 0
        best = go(day + 1, min(k, battery + 2))
        if battery > 0:
            best = max(best, views[day] + go(day + 1, battery - 1))
        return best

    return go(0, k)
