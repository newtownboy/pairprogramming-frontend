def solution(snow, turn):
    best = snow[0]
    for row in snow[1:]:
        # 양 끝에 절대 고르지 않을 값을 붙여 언덕 밖을 막는다
        side = [-10 ** 9, *best, -10 ** 9]
        best = [score + max(side[j + 1], side[j] - turn, side[j + 2] - turn) for j, score in enumerate(row)]
    return max(best)
