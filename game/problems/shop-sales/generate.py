import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, m = rng.randrange(1, 8), rng.randrange(1, 8)
        top, d = 8, rng.randrange(0, 7)
    else:
        n, m = 350, 350
        # 값의 종류가 적으면 최댓값이 많아져 답이 커진다
        top, d = 4, rng.randrange(1, 4)
    return [[[rng.randrange(top) for _ in range(m)] for _ in range(n)], d]


def edge_cases():
    return [
        [[[0]], 0],
        [[[4]], 1],
        [[[5, 5, 5]], 0],
        [[[2, 7, 7], [0, 1, 7]], 6],
        [[[9, 1], [9, 1]], 3],
        [[[3], [10], [4]], 1],
    ]


def check_input(sales, d):
    assert 1 <= len(sales) <= 350 and 1 <= len(sales[0]) <= 350
    assert all(len(row) == len(sales[0]) for row in sales)
    assert all(0 <= sold <= 1000 for row in sales for sold in row)
    assert 0 <= d <= 1000
