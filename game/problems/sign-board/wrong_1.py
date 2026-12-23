def solution(board, presses):
    rows = {index for kind, index in presses if kind == 0}
    cols = {index for kind, index in presses if kind == 1}
    lit = 0
    for i, row in enumerate(board):
        for j, bulb in enumerate(row):
            lit += (bulb + (i in rows) + (j in cols)) % 2
    return lit
