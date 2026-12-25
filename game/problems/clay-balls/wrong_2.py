def solution(works):
    placed = []
    for size in works:
        if size:
            placed.append(size)
        elif placed:
            placed.pop()
    line = []
    for size in placed:
        while line and line[-1] == size:
            line.pop()
            size += 1
        line.append(size)
    return line
