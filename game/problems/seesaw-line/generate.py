import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, most = rng.randrange(1, 11), 4
    elif seed % 2:
        # 시작마다 끝까지 더하는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        n, most = 9000, 1000
    else:
        n, most = 200000, 1000
    return [[rng.choice([-1, 1]) * rng.randrange(1, most + 1) for _ in range(n)]]


def edge_cases():
    return [
        [[1]],
        [[5, -5]],
        [[1, -1, 2, -2]],
        [[3, 1, -1, 1, -1]],
        [[2, -2, 7, 4, -4]],
        [[-1000, 1000, 1000]],
    ]


def check_input(kids):
    assert 1 <= len(kids) <= 200000
    assert all(kid != 0 and -1000 <= kid <= 1000 for kid in kids)
