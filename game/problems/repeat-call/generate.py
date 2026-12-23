import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, people, step, t = rng.randrange(1, 15), rng.randrange(1, 5), 4, rng.randrange(0, 8)
    else:
        # 고객이 많아야 바로 전 전화가 멀리 있다
        n, people, step, t = 10000, 15000, 20, rng.randrange(20000, 60000)
    times, now = [], 0
    for _ in range(n):
        now += rng.randrange(step)
        times.append(now)
    return [times, [rng.randrange(1, people + 1) for _ in range(n)], t]


def edge_cases():
    return [
        [[0], [1], 0],
        [[5, 5], [3, 3], 0],
        [[0, 6], [1, 1], 6],
        [[0, 6, 12], [1, 1, 1], 7],
        [[0, 1, 2], [1, 2, 3], 100],
        [[0, 9, 10], [1, 1, 1], 1],
    ]


def check_input(times, callers, t):
    assert 1 <= len(times) == len(callers) <= 10000
    assert times == sorted(times) and 0 <= times[0] and times[-1] <= 1000000
    assert all(1 <= c <= 10 ** 9 for c in callers)
    assert 0 <= t <= 1000000
