import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, m, top = rng.randrange(1, 7), rng.randrange(1, 7), 9
    else:
        n, m, top = 350, 350, 1000
    return [[[rng.randrange(1, top + 1) for _ in range(m)] for _ in range(n)]]


def edge_cases():
    return [
        [[[7]]],
        [[[5, 5]]],
        [[[2], [9], [4]]],
        [[[9, 1], [1, 9]]],
        [[[9, 3, 9], [2, 9, 1]]],
        [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]],
    ]


def check_input(powers):
    assert 1 <= len(powers) <= 350 and 1 <= len(powers[0]) <= 350
    assert all(len(row) == len(powers[0]) for row in powers)
    assert all(type(p) is int and 1 <= p <= 1000 for row in powers for p in row)
