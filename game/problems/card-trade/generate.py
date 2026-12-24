import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, kinds = rng.randrange(1, 15), rng.randrange(2, 5)
    else:
        # 카드 종류가 많아야 상대를 못 만난 사람이 쌓인다
        n, kinds = 10000, 300
    return [[rng.sample(range(1, kinds + 1), 2) for _ in range(n)]]


def edge_cases():
    return [
        [[[1, 2]]],
        [[[1, 2], [2, 1]]],
        [[[1, 2], [2, 3], [3, 1]]],
        [[[1, 2], [1, 2], [2, 1], [2, 1]]],
        [[[1, 2], [2, 1], [2, 1], [3, 4], [5, 6]]],
        [[[1, 12], [11, 2], [2, 11], [12, 1]]],
    ]


def check_input(people):
    assert 1 <= len(people) <= 10000
    assert all(len(p) == 2 and p[0] != p[1] for p in people)
    assert all(1 <= card <= 10 ** 9 for p in people for card in p)
