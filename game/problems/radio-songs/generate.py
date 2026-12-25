import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        return [[rng.randrange(1, 10) for _ in range(rng.randrange(1, 11))], rng.randrange(4), rng.randrange(1, 31)]
    if seed % 2:
        # 시작마다 다시 더하는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        return [[rng.randrange(1, 10001) for _ in range(14000)], 30, 10000000]
    return [[rng.randrange(1, 10001) for _ in range(200000)], 30, 400000000]


def edge_cases():
    return [
        [[5], 1000, 5],
        [[5], 0, 4],
        [[3, 3, 3, 3], 1, 7],
        [[9, 1, 1, 8], 0, 10],
        [[8, 1, 1, 8, 1, 1], 2, 4],
        [[10000] * 5, 1000, 1000000000],
    ]


def check_input(songs, talk, limit):
    assert 1 <= len(songs) <= 200000 and all(1 <= song <= 10000 for song in songs)
    assert 0 <= talk <= 1000 and 1 <= limit <= 10 ** 9
