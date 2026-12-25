import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, kinds, most = rng.randrange(1, 19), rng.randrange(1, 4), 8
    elif seed % 2:
        # 모든 순서로 다 사 보는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        n = 41
        return [n, [[c, c * 100 - rng.randrange(60)] for c in (2, 3, 5, 7)]]
    else:
        n, kinds, most = 10000, 10, 1000
    counts = [rng.randrange(1, most + 1) for _ in range(kinds)]
    return [n, [[c, max(1, c * 100 - rng.randrange(80) * min(c, 9))] for c in counts]]


def edge_cases():
    return [
        [1, [[1, 100000]]],
        [1, [[2, 10]]],
        [6, [[3, 50]]],
        [6, [[4, 40], [3, 60]]],
        [8, [[5, 50], [4, 60], [1, 90]]],
        [5, [[5, 90], [5, 70], [2, 30]]],
        [10, [[7, 70], [3, 80], [5, 60]]],
    ]


def check_input(n, bundles):
    assert 1 <= n <= 10000 and 1 <= len(bundles) <= 10
    assert all(1 <= count <= 1000 and 1 <= price <= 100000 for count, price in bundles)
