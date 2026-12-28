import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        cups = [rng.randrange(5, 21) for _ in range(rng.randrange(1, 7))]
        guests = [[rng.randrange(8), low := rng.randrange(1, 14), low + rng.randrange(6)] for _ in range(rng.randrange(1, 7))]
        return [cups, guests]
    # 잔마다 모두 살피는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기와 가장 큰 크기
    n = 9000 if seed % 2 else 50000
    wide = 10 ** 9 // n * 40
    guests = []
    for _ in range(n):
        time, low = rng.randrange(4 * 10 ** 8), rng.randrange(1, 5 * 10 ** 8)
        guests.append([time, low, low + rng.randrange(wide)])
    return [[rng.randrange(1, 10 ** 9 + 1) for _ in range(n)], guests]


def edge_cases():
    return [
        [[5], [[0, 5, 5]]],
        [[5], [[5, 1, 9]]],
        [[10, 20], [[0, 5, 30], [0, 8, 12]]],
        [[10, 11], [[0, 9, 11], [0, 10, 10], [0, 1, 9]]],
        [[10, 30], [[0, 5, 12], [0, 8, 13]]],
        [[7, 7, 7], [[2, 5, 5], [1, 6, 6]]],
        [[1000000000], [[1000000000, 1, 1000000000], [999999999, 1, 1]]],
    ]


def check_input(cups, guests):
    assert 1 <= len(cups) <= 50000 and 1 <= len(guests) <= 50000
    assert all(1 <= cup <= 10 ** 9 for cup in cups)
    assert all(0 <= time <= 10 ** 9 and 1 <= low <= high <= 10 ** 9 for time, low, high in guests)
