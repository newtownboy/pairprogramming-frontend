import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, m = rng.randrange(1, 7), rng.randrange(2, 7)
        cells = [[rng.choice("...##PPPE") for _ in range(m)] for _ in range(n)]
        return [["".join(row) for row in cells], rng.randrange(1, 6)]
    n, m = 100, 100
    cells = [["P" if rng.randrange(40) == 0 else "." for _ in range(m)] for _ in range(n)]
    # 다섯 줄마다 문이 두 개뿐인 벽을 세워 돌아가게 한다
    for r in range(4, n, 5):
        doors = {rng.randrange(m), rng.randrange(m)}
        cells[r] = ["." if c in doors else "#" for c in range(m)]
    cells[0][rng.randrange(m)] = "E"
    cells[1][rng.randrange(m)] = "E"
    return [["".join(row) for row in cells], rng.randrange(400, 700)]


def edge_cases():
    return [
        [["."], 1],
        [["PP"], 5],
        [["PE"], 1],
        [["P#E", "..."], 2],
        [["P#E", "..."], 4],
        [["PPPE"], 2],
        [["E.P.E", "#####", "P...E"], 3],
    ]


def check_input(floor, t):
    assert 1 <= len(floor) <= 100 and 1 <= len(floor[0]) <= 100
    assert all(len(row) == len(floor[0]) and set(row) <= set(".#PE") for row in floor)
    assert 1 <= t <= 10000
