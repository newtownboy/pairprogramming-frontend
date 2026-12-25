def solution(works):
    line = []
    for size in works:
        if size == 0:
            if line:
                line.pop()
        elif line and line[-1] == size:
            line[-1] += 1
        else:
            line.append(size)
    return line
