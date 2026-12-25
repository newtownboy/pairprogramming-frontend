import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        first, more, names, most = 1, rng.randrange(1, 15), 4, 6
    elif seed % 2:
        # 손님마다 모두 살피는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        first, more, names, most = 8000, 32000, 10000, 10 ** 9
    else:
        first, more, names, most = 60000, 139999, 80000, 10 ** 9
    events = [[1, rng.randrange(1, names + 1), rng.randrange(1, most + 1)] for _ in range(first)]
    for _ in range(more):
        kind = rng.choice([1, 1, 1, 2, 3, 3])
        events.append([kind, rng.randrange(1, names + 1) if kind < 3 else 0, rng.randrange(1, most + 1) if kind == 1 else 0])
    return [events + [[3, 0, 0]]]


def edge_cases():
    return [
        [[[3, 0, 0]]],
        [[[2, 1, 0], [3, 0, 0]]],
        [[[1, 1, 5], [1, 2, 7], [1, 1, 9], [3, 0, 0], [3, 0, 0], [3, 0, 0]]],
        [[[1, 1, 5], [1, 1, 8], [1, 1, 5], [3, 0, 0], [3, 0, 0]]],
        [[[1, 1, 5], [2, 1, 0], [1, 1, 9], [1, 2, 6], [3, 0, 0], [3, 0, 0]]],
        [[[1, 1000000000, 1000000000], [1, 999999999, 1000000000], [3, 0, 0]]],
    ]


def check_input(events):
    assert 1 <= len(events) <= 200000 and any(event[0] == 3 for event in events)
    for kind, item, price in events:
        assert kind in (1, 2, 3)
        assert 1 <= item <= 10 ** 9 if kind < 3 else item == 0
        assert 1 <= price <= 10 ** 9 if kind == 1 else price == 0
