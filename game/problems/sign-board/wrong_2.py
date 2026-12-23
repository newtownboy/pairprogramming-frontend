def solution(board, presses):
    row_flips = [0] * len(board)
    col_flips = [0] * len(board[0])
    for kind, index in presses:
        if kind == 0:
            row_flips[index] ^= 1
        else:
            col_flips[index] ^= 1
    lit = 0
    for i, row in enumerate(board):
        for j, bulb in enumerate(row):
            if row_flips[i] or col_flips[j]:
                bulb = 1 - bulb
            lit += bulb
    return lit
