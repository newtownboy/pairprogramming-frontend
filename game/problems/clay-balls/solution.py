def solution(works):
    line = []
    for size in works:
        if size == 0:
            if line:
                line.pop()
            continue
        while line and line[-1] == size:
            line.pop()
            size += 1
        line.append(size)
    return line
