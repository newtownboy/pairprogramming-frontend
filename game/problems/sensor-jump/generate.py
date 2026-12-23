import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, machines, top, d = rng.randrange(1, 15), rng.randrange(1, 5), 10, rng.randrange(1, 6)
    else:
        # 장비가 많아야 바로 전 값이 멀리 있다
        n, machines, top, d = 10000, 15000, 100000, rng.randrange(1000, 50000)
    devices = [rng.randrange(1, machines + 1) for _ in range(n)]
    return [devices, [rng.randrange(-top, top + 1) for _ in range(n)], d]


def edge_cases():
    return [
        [[1], [100], 1],
        [[1, 2], [0, 50], 10],
        [[1, 1], [-5, 5], 10],
        [[1, 1, 1], [0, 10, 12], 5],
        [[1, 1], [10, 0], 5],
        [[1, 2, 1, 2], [0, 7, 6, 8], 6],
    ]


def check_input(devices, values, d):
    assert 1 <= len(devices) == len(values) <= 10000
    assert all(1 <= x <= 10 ** 9 for x in devices)
    assert all(-100000 <= v <= 100000 for v in values)
    assert 1 <= d <= 200000
