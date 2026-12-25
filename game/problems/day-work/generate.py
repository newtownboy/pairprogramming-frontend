import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, m, top, pay = rng.randrange(1, 7), rng.randrange(1, 9), 10, 30
    else:
        n, m, top, pay = 5000, 10000, 1000000, 1000000
    people = [rng.randrange(1, top + 1) for _ in range(n)]
    return [people, [[rng.randrange(1, top + 1), rng.randrange(1, pay + 1)] for _ in range(m)]]


def edge_cases():
    return [
        [[1], [[1, 10]]],
        [[1], [[2, 10]]],
        [[5, 1], [[1, 9], [4, 8]]],
        [[2, 2], [[2, 5], [9, 90], [1, 6], [8, 80]]],
        [[7, 7, 7], [[7, 3], [1, 3]]],
        [[4, 9, 2, 9], [[3, 50], [2, 60], [9, 10], [9, 20], [1, 5]]],
    ]


def check_input(people, jobs):
    assert 1 <= len(people) <= 5000 and 1 <= len(jobs) <= 10000
    assert all(type(p) is int and 1 <= p <= 1000000 for p in people)
    assert all(1 <= grade <= 1000000 and 1 <= pay <= 1000000 for grade, pay in jobs)
