import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        breads = [rng.randrange(1, 16) for _ in range(rng.randrange(1, 6))]
        jams = [rng.randrange(1, 16) for _ in range(rng.randrange(1, 6))]
        line = rng.randrange(5, 25)
        return [breads, jams, line, rng.randrange(line + 1), rng.randrange(1, len(breads) * len(jams) + 1)]
    # 모든 세트를 만드는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기와 가장 큰 크기
    n = 2500 if seed % 2 else 10000
    prices = [[rng.randrange(1, 10 ** 9 + 1) for _ in range(n)] for _ in range(2)]
    return [*prices, 10 ** 9, 3 * 10 ** 8, n * n // 2]


def edge_cases():
    return [
        [[1], [1], 1, 0, 1],
        [[5], [5], 10, 10, 1],
        [[5], [5], 11, 11, 1],
        [[10, 40], [30, 5, 20], 50, 25, 3],
        [[1, 2, 3], [4, 5, 6], 7, 7, 9],
        [[4, 4], [6, 6], 10, 3, 4],
        [[1000000000], [1000000000], 2000000000, 1, 1],
    ]


def check_input(breads, jams, line, off, k):
    assert 1 <= len(breads) <= 10000 and 1 <= len(jams) <= 10000
    assert all(1 <= price <= 10 ** 9 for price in breads + jams)
    assert 1 <= line <= 2 * 10 ** 9 and 0 <= off <= line and 1 <= k <= len(breads) * len(jams)
