import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, m = rng.randrange(2, 8), rng.randrange(2, 8)
        low, high = -5, 6
    else:
        n, m = 350, 350
        low, high = -50, 51
    return [[[rng.randrange(low, high) for _ in range(m)] for _ in range(n)]]


def edge_cases():
    return [
        [[[7]]],
        [[[3, 3], [3, 3]]],
        [[[1, 2, 5]]],
        [[[0, 1], [0, 2]]],
        [[[-1, -2, -2], [5, 0, 0], [0, 0, 1]]],
        [[[1, 0], [2, 9], [2, 9]]],
    ]


def check_input(temps):
    assert 1 <= len(temps) <= 350 and 1 <= len(temps[0]) <= 350
    assert all(len(row) == len(temps[0]) for row in temps)
    assert all(type(t) is int and -50 <= t <= 50 for row in temps for t in row)
