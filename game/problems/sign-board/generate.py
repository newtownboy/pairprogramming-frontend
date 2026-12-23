import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, m, count = rng.randrange(1, 6), rng.randrange(1, 6), rng.randrange(0, 10)
    else:
        n, m, count = 200, 200, 200000
    board = [[rng.randrange(2) for _ in range(m)] for _ in range(n)]
    presses = []
    for _ in range(count):
        kind = rng.randrange(2)
        presses.append([kind, rng.randrange(m if kind else n)])
    return [board, presses]


def edge_cases():
    return [
        [[[1]], []],
        [[[0]], [[0, 0], [1, 0]]],
        [[[0, 0, 0]], [[0, 0], [0, 0]]],
        [[[0, 0], [0, 0], [0, 0]], [[0, 1], [1, 1]]],
        [[[1, 1, 1], [1, 1, 1]], [[0, 0], [0, 1]]],
    ]


def check_input(board, presses):
    n, m = len(board), len(board[0])
    assert 1 <= n <= 200 and 1 <= m <= 200
    assert all(len(row) == m for row in board)
    assert all(bulb in (0, 1) for row in board for bulb in row)
    assert 0 <= len(presses) <= 200000
    assert all(kind in (0, 1) and 0 <= index < (m if kind else n) for kind, index in presses)
