import random


def generate(seed, size):
    rng = random.Random(seed)
    n = rng.randrange(1, 6) if size == "small" else 50000
    clock = lambda: f"{rng.randrange(24):02d}:{rng.randrange(60):02d}"
    return [[f"{clock()}-{clock()}" for _ in range(n)]]


def edge_cases():
    return [
        [["00:00-00:01"]],
        [["10:00-10:00"]],
        [["00:00-00:00", "08:20-16:40"]],
        [["13:05-13:05", "13:05-13:04"]],
        [["23:59-00:00", "00:00-23:59"]],
        [["06:00-14:00"]],
        [["06:00-09:59", "06:00-10:01"]],
    ]


def check_input(records):
    assert 1 <= len(records) <= 50000
    for record in records:
        assert len(record) == 11 and record[5] == "-"
        for clock in record.split("-"):
            assert clock[2] == ":" and 0 <= int(clock[:2]) < 24 and 0 <= int(clock[3:]) < 60
