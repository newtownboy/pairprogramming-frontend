# 스위치를 누를 때마다 그 줄의 전구를 모두 바꾼다
def solution(board, presses):
    for kind, index in presses:
        if kind == 0:
            board[index] = [1 - bulb for bulb in board[index]]
        else:
            for row in board:
                row[index] = 1 - row[index]
    return sum(map(sum, board))
