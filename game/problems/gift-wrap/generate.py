import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n = rng.randrange(1, 6)
        m, top, price = n + rng.randrange(0, 5), 12, 20
    else:
        n, m, top, price = 5000, 10000, 1000000, 10000
    # 선물이 상자보다 조금 작아야 담을 수 있는 경우와 없는 경우가 섞인다
    gifts = [rng.randrange(1, top * 3 // 4 + 1) for _ in range(n)]
    return [gifts, [[rng.randrange(1, top + 1), rng.randrange(1, price + 1)] for _ in range(m)]]


def edge_cases():
    return [
        [[4], [[4, 30]]],
        [[4], [[3, 30]]],
        [[2, 2], [[9, 10]]],
        [[3], [[3, 90], [8, 20]]],
        [[2, 9], [[9, 10], [4, 60]]],
        [[5, 5, 5], [[5, 7], [5, 7], [6, 7], [7, 1]]],
        [[1, 6, 8], [[8, 40], [7, 50], [9, 5], [1, 45]]],
    ]


def check_input(gifts, boxes):
    assert 1 <= len(gifts) <= 5000 and 1 <= len(boxes) <= 10000
    assert all(type(g) is int and 1 <= g <= 1000000 for g in gifts)
    assert all(1 <= size <= 1000000 and 1 <= price <= 10000 for size, price in boxes)
