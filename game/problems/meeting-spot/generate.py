import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, m = rng.randrange(1, 7), rng.randrange(2, 7)
        cells = [[rng.choice(".....##SS") for _ in range(m)] for _ in range(n)]
        (ar, ac), (br, bc) = rng.sample([(r, c) for r in range(n) for c in range(m)], 2)
        cells[ar][ac], cells[br][bc] = "A", "B"
        return [["".join(row) for row in cells]]
    n, m = 100, 100
    # 쉼터는 아래쪽 절반에만 두고 두 사람은 맨 위에 둔다
    cells = [["S" if r >= 50 and rng.randrange(20) == 0 else "." for _ in range(m)] for r in range(n)]
    # 다섯 줄마다 다리가 두 개뿐인 연못을 놓아 돌아가게 한다
    for r in range(4, n, 5):
        bridges = {rng.randrange(m), rng.randrange(m)}
        cells[r] = ["." if c in bridges else "#" for c in range(m)]
    cells[0][rng.randrange(m)] = "A"
    cells[1][rng.randrange(m)] = "B"
    return [["".join(row) for row in cells]]


def edge_cases():
    return [
        [["AB"]],
        [["ASB"]],
        [["ABS"]],
        [["AS.B"]],
        [["AS...SB"]],
        [["A#S", "B#."]],
        [["S.A", "##.", "S.B"]],
    ]


def check_input(park):
    assert 1 <= len(park) <= 100 and 2 <= len(park[0]) <= 100
    assert all(len(row) == len(park[0]) and set(row) <= set(".#ABS") for row in park)
    cells = "".join(park)
    assert cells.count("A") == 1 and cells.count("B") == 1
