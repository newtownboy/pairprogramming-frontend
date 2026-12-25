import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, k, top = rng.randrange(1, 11), rng.randrange(1, 5), 30
    elif seed % 2:
        # 모든 일정을 다 해 보는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        n, k, top = 23, 6, 10000
    else:
        n, k, top = 5000, 10, 10000
    return [[rng.randrange(1, top + 1) for _ in range(n)], k]


def edge_cases():
    return [
        [[7], 1],
        [[1, 9], 1],
        [[5, 5, 5], 10],
        [[1, 8, 8], 1],
        [[3, 1, 9, 9, 9], 2],
        [[1, 1, 1, 20, 20, 20, 20], 3],
    ]


def check_input(views, k):
    assert 1 <= len(views) <= 5000 and 1 <= k <= 10
    assert all(type(v) is int and 1 <= v <= 10000 for v in views)
