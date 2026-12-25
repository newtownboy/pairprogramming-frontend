def solution(stains, count):
    stains = sorted(set(stains))

    def enough(length):
        used, end = 0, -1
        for stain in stains:
            if stain >= end:
                used += 1
                end = stain + length
        return used <= count

    low, high = 0, stains[-1] - stains[0] + 1
    while low < high:
        middle = (low + high) // 2
        if enough(middle):
            high = middle
        else:
            low = middle + 1
    return low
