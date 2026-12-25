import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        return [[rng.choice([0, 1, 1, 2, 2, 3]) for _ in range(rng.randrange(1, 13))]]
    # 줄을 매번 살피는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기와 가장 큰 크기
    n = 10000 if seed % 2 else 200000
    works = []
    while len(works) < n:
        if rng.random() < 0.1:
            works.append(0)
        elif rng.random() < 0.05:
            # 큰 것부터 이어 놓은 뒤 가장 작은 것을 한 번 더 놓아 한꺼번에 붙게 한다
            top = rng.randrange(100, 10 ** 9)
            works += list(range(top, top - 20, -1)) + [top - 19]
        else:
            works.append(rng.randrange(1, 10 ** 9 + 1))
    return [works[:n]]


def edge_cases():
    return [
        [[0]],
        [[4]],
        [[3, 2, 1, 1]],
        [[2, 2, 0, 5]],
        [[1, 1, 1, 1]],
        [[1000000000, 1000000000]],
        [[7, 0, 0, 7]],
    ]


def check_input(works):
    assert 1 <= len(works) <= 200000
    assert all(0 <= size <= 10 ** 9 for size in works)
