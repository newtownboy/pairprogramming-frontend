def solution(floor, t):
    people, exits = [], []
    for r, row in enumerate(floor):
        for c, cell in enumerate(row):
            if cell == "P":
                people.append((r, c))
            elif cell == "E":
                exits.append((r, c))
    return sum(any(abs(r - er) + abs(c - ec) <= t for er, ec in exits) for r, c in people)
