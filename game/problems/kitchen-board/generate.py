import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        first, more, most = 0, rng.randrange(1, 15), 5
    elif seed % 2:
        # 가져갈 때마다 모두 살피는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        first, more, most = 5000, 18000, 10 ** 9
    else:
        first, more, most = 60000, 139999, 10 ** 9
    buttons = [[1, rng.randrange(1, most + 1)] for _ in range(first)]
    for _ in range(more):
        kind = rng.choice([1, 1, 1, 2, 2, 3, 3])
        buttons.append([kind, rng.randrange(1, most + 1) if kind == 1 else 0])
    return [buttons + [[2, 0]]]


def edge_cases():
    return [
        [[[2, 0]]],
        [[[3, 0], [1, 1], [3, 0], [3, 0], [2, 0]]],
        [[[1, 7], [2, 0], [2, 0], [3, 0], [2, 0]]],
        [[[1, 3], [1, 8], [2, 0], [3, 0], [2, 0], [2, 0]]],
        [[[1, 3], [1, 8], [2, 0], [3, 0], [3, 0], [3, 0], [1, 2], [2, 0], [2, 0]]],
        [[[1, 1000000000], [1, 1000000000], [2, 0], [3, 0], [3, 0], [1, 1000000000], [2, 0], [2, 0]]],
    ]


def check_input(buttons):
    assert 1 <= len(buttons) <= 200000 and any(kind == 2 for kind, _ in buttons)
    for kind, urgency in buttons:
        assert kind in (1, 2, 3)
        assert 1 <= urgency <= 10 ** 9 if kind == 1 else urgency == 0
