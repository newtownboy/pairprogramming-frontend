import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        ships, n, most = rng.randrange(1, 7), rng.randrange(1, 7), 20
    elif seed % 2:
        # 배를 하나씩 살피는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        ships, n, most = 10000, 25000, 10 ** 9
    else:
        ships, n, most = 100000, 100000, 10 ** 9
    ferries = sorted(rng.sample(range(most + 1), ships))
    return [ferries, [[rng.randrange(most // 2), rng.randrange(most // 2 + 2)] for _ in range(n)]]


def edge_cases():
    return [
        [[0], [[0, 0]]],
        [[5], [[5, 1]]],
        [[5], [[2, 3], [0, 1]]],
        [[1, 1000000000], [[0, 2], [1000000000, 1000000000]]],
        [[3, 6, 9], [[2, 5], [9, 0], [0, 9]]],
    ]


def check_input(ferries, people):
    assert 1 <= len(ferries) <= 100000 and 1 <= len(people) <= 100000
    assert all(0 <= t <= 10 ** 9 for t in ferries) and all(a < b for a, b in zip(ferries, ferries[1:]))
    assert all(0 <= t <= 10 ** 9 for pair in people for t in pair)
