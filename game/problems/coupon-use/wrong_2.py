def solution(codes, amounts, inputs):
    total = 0
    for code in inputs:
        if code in codes:
            i = codes.index(code)
            total += amounts[i]
            codes.pop(i)
    return total
