import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        return [[rng.randrange(25) for _ in range(rng.randrange(1, 9))], rng.randrange(1, 5)]
    if seed % 2:
        # 길이를 1씩 늘리는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        return [[rng.randrange(1000000) for _ in range(30000)], 250]
    return [[rng.randrange(10 ** 9 + 1) for _ in range(100000)], 300]


def edge_cases():
    return [
        [[0], 1],
        [[4, 4, 4], 1],
        [[999999500, 1000000000], 1],
        [[0, 1000000000], 2],
        [[1, 2, 3, 4, 5, 6], 3],
        [[0, 1, 2, 50, 51, 100], 3],
        [[9, 3, 6], 100000],
    ]


def check_input(stains, count):
    assert 1 <= len(stains) <= 100000 and 1 <= count <= 100000
    assert all(0 <= stain <= 10 ** 9 for stain in stains)
