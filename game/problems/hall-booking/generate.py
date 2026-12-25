import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, teams, last, longest, clean = rng.randrange(1, 9), 3, 20, 7, rng.randrange(5)
    elif seed % 2:
        # 앞의 신청을 모두 살피는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        n, teams, last, longest, clean = 10000, 300, 10 ** 9, 10 ** 6, 10 ** 5
    else:
        n, teams, last, longest, clean = 100000, 1000, 10 ** 9, 10 ** 5, 10 ** 4
    requests = []
    for _ in range(n):
        start = rng.randrange(last)
        end = min(last, start + rng.randrange(1, longest + 1))
        requests.append([rng.randrange(1, teams + 1), start, end, rng.randrange(1, 10 ** 6 + 1 if size == "large" else 20)])
    return [requests, clean]


def edge_cases():
    return [
        [[[1, 0, 1, 5]], 1000000000],
        [[[1, 0, 5, 3], [1, 5, 9, 4]], 3],
        [[[1, 0, 5, 3], [2, 5, 9, 4]], 0],
        [[[1, 0, 3, 5], [2, 1, 9, 100], [1, 4, 6, 5]], 1],
        [[[1, 0, 3, 5], [2, 4, 5, 5], [1, 6, 9, 5]], 1],
        [[[1, 0, 3, 5], [2, 4, 5, 5], [1, 6, 9, 5]], 2],
        [[[1, 0, 1000000000, 1000000], [1, 0, 1000000000, 999999]], 0],
    ]


def check_input(requests, clean):
    assert 1 <= len(requests) <= 100000 and 0 <= clean <= 10 ** 9
    for team, start, end, fee in requests:
        assert 1 <= team <= 100000 and 0 <= start < end <= 10 ** 9 and 1 <= fee <= 10 ** 6
