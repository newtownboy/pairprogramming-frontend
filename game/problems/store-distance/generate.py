import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, m = rng.randrange(1, 7), rng.randrange(2, 7)
        cells = [[rng.choice("......#HHC") for _ in range(m)] for _ in range(n)]
        cells[rng.randrange(n)][rng.randrange(m)] = "H"
        return [["".join(row) for row in cells]]
    n, m = 100, 100
    cells = [["H" if rng.randrange(40) == 0 else "." for _ in range(m)] for _ in range(n)]
    # 다섯 줄마다 다리가 두 개뿐인 강을 놓아 돌아가게 한다. 모든 집은 이어져 있다
    for r in range(4, n, 5):
        bridges = {rng.randrange(m), rng.randrange(m)}
        cells[r] = ["." if c in bridges else "#" for c in range(m)]
    cells[0][rng.randrange(m)] = "C"
    cells[1][rng.randrange(m)] = "C"
    return [["".join(row) for row in cells]]


def edge_cases():
    return [
        [["H"]],
        [["CH"]],
        [["CH#H"]],
        [["CHHH"]],
        [["H#C", "..."]],
        [["C...H...C"]],
        [["HC", "##", "HC"]],
    ]


def check_input(town):
    assert 1 <= len(town) <= 100 and 1 <= len(town[0]) <= 100
    assert all(len(row) == len(town[0]) and set(row) <= set(".#HC") for row in town)
    assert any("H" in row for row in town)
