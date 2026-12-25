import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        return [[rng.randrange(1, 13) for _ in range(rng.randrange(1, 7))], rng.randrange(1, 9)]
    if seed % 2:
        # 손님마다 모두 살피는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        return [[rng.randrange(1, 10 ** 9 + 1) for _ in range(3000)], 12000]
    return [[rng.randrange(1, 10 ** 9 + 1) for _ in range(100000)], 100000]


def edge_cases():
    return [
        [[1], 5],
        [[9], 1],
        [[1000000000], 100000],
        [[8, 8, 8], 2],
        [[3, 5, 5, 2], 3],
        [[1, 1, 1], 4],
    ]


def check_input(jars, guests):
    assert 1 <= len(jars) <= 100000 and 1 <= guests <= 100000
    assert all(1 <= amount <= 10 ** 9 for amount in jars)
