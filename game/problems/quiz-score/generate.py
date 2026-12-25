import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        teams, n = rng.randrange(1, 4), rng.randrange(1, 13)
    elif seed % 2:
        # 팀마다 다시 훑는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        teams, n = 3000, 40000
    else:
        teams, n = 50000, 200000
    return [teams, [[rng.randrange(1, teams + 1), int(rng.random() < 0.65)] for _ in range(n)]]


def edge_cases():
    return [
        [1, [[1, 0]]],
        [1, [[1, 0], [1, 1]]],
        [2, [[1, 1], [2, 1], [1, 1], [2, 1]]],
        [1, [[1, 1]] * 5],
        [3, [[2, 1], [2, 1], [2, 0], [2, 1]]],
    ]


def check_input(teams, answers):
    assert 1 <= teams <= 50000 and 1 <= len(answers) <= 200000
    assert all(1 <= team <= teams and right in (0, 1) for team, right in answers)
