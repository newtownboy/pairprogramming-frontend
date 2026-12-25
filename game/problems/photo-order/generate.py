import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, last, pay, rest = rng.randrange(1, 9), rng.randrange(1, 8), 30, 2
    else:
        n, last, pay, rest = 10000, 10000, 1000000, 2000
    orders = [[rng.randrange(1, last + 1), rng.randrange(1, pay + 1)] for _ in range(n)]
    return [orders, rng.sample(range(1, last + 1), min(rest, last - 1))]


def edge_cases():
    return [
        [[[1, 10]], []],
        [[[1, 10]], [1]],
        [[[2, 9], [1, 8]], []],
        [[[1, 1], [2, 50], [2, 60]], []],
        [[[4, 7], [4, 6], [4, 5]], [4, 1, 3]],
        [[[3, 10], [1, 9], [3, 30], [2, 8]], [2, 5]],
    ]


def check_input(orders, closed):
    assert 1 <= len(orders) <= 10000 and 0 <= len(closed) <= 10000
    assert all(1 <= day <= 10000 and 1 <= pay <= 1000000 for day, pay in orders)
    assert len(set(closed)) == len(closed) and all(1 <= day <= 10000 for day in closed)
