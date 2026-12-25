import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        return [[[rng.randrange(31), rng.randrange(1, 6)] for _ in range(rng.randrange(1, 6))], rng.randrange(41)]
    if seed % 2:
        # 하룻밤씩 늘리는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        return [[[rng.randrange(1000000), rng.randrange(1, 501)] for _ in range(10000)], 10000000000]
    return [[[rng.randrange(10 ** 9 + 1), rng.randrange(1, 101)] for _ in range(100000)], 10 ** 12]


def edge_cases():
    return [
        [[[0, 1]], 0],
        [[[5, 5]], 4],
        [[[0, 10000], [1000000000, 1]], 1000000],
        [[[3, 1], [3, 1]], 5],
        [[[1000000000, 1], [0, 10000]], 9999],
    ]


def check_input(lanterns, spare):
    assert 1 <= len(lanterns) <= 100000 and 0 <= spare <= 10 ** 12
    assert all(0 <= oil <= 10 ** 9 and 1 <= burn <= 10000 for oil, burn in lanterns)
