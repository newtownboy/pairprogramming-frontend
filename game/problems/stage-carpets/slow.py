# 길이를 0부터 1씩 늘려 본다
def solution(stains, count):
    stains = sorted(set(stains))
    length = 0
    while True:
        used, end = 0, -1
        for stain in stains:
            if stain > end:
                used += 1
                end = stain + length
        if used <= count:
            return length
        length += 1
