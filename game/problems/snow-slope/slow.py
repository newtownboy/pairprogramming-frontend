# 내려가는 길을 하나하나 끝까지 다 가 본다
def solution(snow, turn):
    last, wide = len(snow) - 1, len(snow[0])

    def go(i, j):
        if i == last:
            return snow[i][j]
        best = go(i + 1, j)
        if j > 0:
            best = max(best, go(i + 1, j - 1) - turn)
        if j < wide - 1:
            best = max(best, go(i + 1, j + 1) - turn)
        return snow[i][j] + best

    return max(go(0, j) for j in range(wide))
