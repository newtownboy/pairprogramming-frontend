import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        rows, cols, n = rng.randrange(1, 5), rng.randrange(1, 5), rng.randrange(1, 13)
    elif seed % 2:
        # 물을 때마다 모두 살피는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        rows, cols, n = 300, 300, 3000
    else:
        rows, cols, n = 1000, 1000, 99999
    calls = []
    for _ in range(n):
        kind = rng.randrange(1, 4)
        most = [rows, cols, rows * cols][kind - 1]
        calls.append([kind, rng.randrange(1, most + 1), rng.randrange(1, most + 1) if kind < 3 else 0])
    return [rows, cols, calls + [[3, rng.randrange(1, rows * cols + 1), 0]]]


def edge_cases():
    return [
        [1, 1, [[3, 1, 0]]],
        [2, 3, [[3, 3, 0], [3, 4, 0], [3, 6, 0]]],
        [3, 1, [[1, 1, 2], [1, 2, 3], [3, 1, 0], [3, 2, 0], [3, 3, 0]]],
        [1, 3, [[2, 1, 2], [2, 2, 3], [3, 1, 0], [3, 2, 0], [3, 3, 0]]],
        [3, 3, [[1, 2, 2], [2, 1, 3], [1, 1, 3], [2, 3, 1], [3, 1, 0], [3, 9, 0]]],
    ]


def check_input(rows, cols, calls):
    assert 1 <= rows <= 1000 and 1 <= cols <= 1000 and 1 <= len(calls) <= 100000
    assert any(kind == 3 for kind, _, _ in calls)
    for kind, a, b in calls:
        assert kind in (1, 2, 3)
        if kind == 3:
            assert 1 <= a <= rows * cols and b == 0
        else:
            assert 1 <= a <= [rows, cols][kind - 1] and 1 <= b <= [rows, cols][kind - 1]
