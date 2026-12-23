def solution(codes, amounts, inputs):
    price = dict(zip(codes, amounts))
    return sum(price.get(code, 0) for code in inputs)
