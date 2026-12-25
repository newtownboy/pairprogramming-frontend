import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        bikes, n, step, most = rng.randrange(1, 5), rng.randrange(1, 11), 4, 12
    elif seed % 2:
        # 자전거를 하나씩 살피는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        bikes, n, step, most = 4000, 45000, 10, 50000
    else:
        bikes, n, step, most = 50000, 100000, 10000, 10 ** 9
    time, visits = 0, []
    for _ in range(n):
        visits.append([time, rng.randrange(1, most + 1)])
        time += rng.randrange(1, step + 1)
    return [bikes, visits]


def edge_cases():
    return [
        [1, [[0, 1]]],
        [1, [[0, 5], [5, 5], [9, 1], [10, 1]]],
        [3, [[0, 5], [1, 1], [2, 1], [8, 1], [9, 1]]],
        [100000, [[0, 1000000000], [1000000000, 1000000000]]],
        [2, [[0, 1000000000], [1, 1000000000], [2, 1], [3, 1]]],
    ]


def check_input(bikes, visits):
    assert 1 <= bikes <= 100000 and 1 <= len(visits) <= 100000
    assert all(0 <= time <= 10 ** 9 and 1 <= ride <= 10 ** 9 for time, ride in visits)
    assert all(a[0] < b[0] for a, b in zip(visits, visits[1:]))
