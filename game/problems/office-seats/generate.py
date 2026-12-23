import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, m = rng.randrange(1, 8), rng.randrange(1, 8)
        k = rng.randrange(0, 7)
    else:
        n, m = 400, 400
        k = rng.randrange(380, 421)
    return [[[rng.randrange(2) for _ in range(m)] for _ in range(n)], k]


def edge_cases():
    return [
        [[[0]], 0],
        [[[1]], 0],
        [[[0, 1, 0, 1, 1]], 3],
        [[[0], [1], [1]], 2],
        [[[0, 0], [0, 0], [0, 0]], 1],
        [[[1, 1, 0], [1, 1, 0], [0, 0, 1]], 3],
    ]


def check_input(seats, k):
    assert 1 <= len(seats) <= 400
    assert 1 <= len(seats[0]) <= 400
    assert all(len(row) == len(seats[0]) for row in seats)
    assert all(seat in (0, 1) for row in seats for seat in row)
    assert 0 <= k <= 800
