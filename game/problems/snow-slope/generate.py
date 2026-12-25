import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, m, top = rng.randrange(1, 7), rng.randrange(1, 6), 20
    elif seed % 2:
        # 모든 길을 다 가 보는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        n, m, top = 14, 6, 1000
    else:
        n, m, top = 300, 300, 1000
    return [[[rng.randrange(top + 1) for _ in range(m)] for _ in range(n)], rng.randrange(top // 2 + 1)]


def edge_cases():
    return [
        [[[0]], 1000],
        [[[3], [4], [5]], 7],
        [[[2, 9, 4]], 0],
        [[[5, 6], [5, 6], [50, 0]], 3],
        [[[8, 5], [9, 0]], 0],
        [[[10, 11], [7, 1], [7, 1]], 4],
        [[[10, 12], [9, 0], [0, 9]], 5],
        [[[0, 0, 0, 0], [0, 3, 0, 0], [0, 0, 3, 0], [50, 0, 0, 0]], 0],
    ]


def check_input(snow, turn):
    assert 1 <= len(snow) <= 300 and 1 <= len(snow[0]) <= 300
    assert all(len(row) == len(snow[0]) for row in snow)
    assert all(type(v) is int and 0 <= v <= 1000 for row in snow for v in row)
    assert 0 <= turn <= 1000
