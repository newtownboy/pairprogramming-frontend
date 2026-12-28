import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, m, top, gap = rng.randrange(1, 7), rng.randrange(1, 7), 6, rng.randrange(1, 5)
    else:
        n, m, top, gap = 100, 100, 10, 7
    heights = [[rng.randrange(top) for _ in range(m)] for _ in range(n)]
    if size == "large":
        # 출발과 도착 근처가 막혀 탐색이 바로 끝나지 않게 한다
        for r, c in ((0, 0), (0, 1), (1, 0), (n - 1, m - 1), (n - 1, m - 2), (n - 2, m - 1)):
            heights[r][c] = 5
    return [heights, gap]


def edge_cases():
    return [
        [[[3]], 0],
        [[[0, 9]], 8],
        [[[9, 0]], 8],
        [[[0, 0, 0], [9, 9, 0], [0, 0, 0], [0, 9, 9], [0, 0, 0]], 1],
        [[[2, 2], [2, 2]], 0],
        [[[1, 9, 1, 1, 1], [1, 9, 1, 9, 1], [1, 1, 1, 9, 1]], 3],
        [[[4, 4, 4, 4], [0, 0, 0, 4], [4, 4, 4, 4], [4, 0, 0, 0], [4, 4, 4, 4]], 2],
    ]


def check_input(heights, gap):
    assert 1 <= len(heights) <= 100 and 1 <= len(heights[0]) <= 100
    assert all(len(row) == len(heights[0]) for row in heights)
    assert all(0 <= h <= 1000 for row in heights for h in row)
    assert 0 <= gap <= 1000
