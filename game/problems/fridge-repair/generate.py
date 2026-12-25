import random


def generate(seed, size):
    rng = random.Random(seed)
    n, top = (rng.randrange(1, 8), 12) if size == "small" else (5000, 1000)
    return [[[rng.randrange(1, top + 1), rng.randrange(1, top + 1)] for _ in range(n)]]


def edge_cases():
    return [
        [[[7, 9]]],
        [[[2, 5], [2, 5]]],
        [[[3, 30], [2, 4]]],
        [[[50, 12], [1, 10], [2, 11]]],
        [[[4, 8], [2, 4], [6, 12]]],
        [[[1000, 1000], [1, 1], [999, 1000]]],
    ]


def check_input(fridges):
    assert 1 <= len(fridges) <= 5000
    assert all(len(f) == 2 for f in fridges)
    assert all(type(v) is int and 1 <= v <= 1000 for f in fridges for v in f)
