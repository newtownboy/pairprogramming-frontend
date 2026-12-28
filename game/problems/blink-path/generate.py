import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        rows, cols = rng.randrange(1, 5), rng.randrange(2, 6)
        cells = [rng.choice("...001122#") for _ in range(rows * cols)]
        start, end = rng.sample(range(rows * cols), 2)
        cells[start], cells[end] = "S", "E"
        return [["".join(cells[r * cols:(r + 1) * cols]) for r in range(rows)]]
    # 1초마다 모두 다시 구하는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기와 가장 큰 크기
    side = 75 if seed % 2 else 150
    pond = [[rng.choice("....012") for _ in range(side)] for _ in range(side)]
    # 물길로 막고 끝에 한 칸씩만 남겨 멀리 돌아가게 한다
    for i, r in enumerate(range(6, side - 1, 7)):
        pond[r] = ["#"] * side
        pond[r][-1 if i % 2 == 0 else 0] = "."
    pond[0][0], pond[-1][side // 2] = "S", "E"
    return [["".join(line) for line in pond]]


def edge_cases():
    return [
        [["SE"]],
        [["S#E"]],
        [["S0E"]],
        [["S1E"]],
        [["S12E"]],
        [["S21E"]],
        [["S1", "#0", "E2"]],
        [["S...", "###1", "E.2."]],
    ]


def check_input(pond):
    assert 1 <= len(pond) <= 150 and 1 <= len(pond[0]) <= 150
    assert all(len(line) == len(pond[0]) and set(line) <= set("SE.#012") for line in pond)
    text = "".join(pond)
    assert text.count("S") == 1 and text.count("E") == 1
