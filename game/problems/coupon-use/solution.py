def solution(codes, amounts, inputs):
    left = dict(zip(codes, amounts))
    return sum(left.pop(code, 0) for code in inputs)
