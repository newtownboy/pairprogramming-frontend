# 일을 할 때마다 줄을 처음부터 살펴 붙을 공을 찾는다
def solution(works):
    line = []
    for size in works:
        if size == 0:
            line = line[:-1]
            continue
        line = line + [size]
        found = True
        while found:
            found = False
            for i in range(len(line) - 1):
                if line[i] == line[i + 1]:
                    line = line[:i] + [line[i] + 1] + line[i + 2:]
                    found = True
                    break
    return line
