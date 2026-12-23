# 입력마다 쿠폰 목록과 쓴 목록을 처음부터 찾는다
def solution(codes, amounts, inputs):
    used = []
    total = 0
    for code in inputs:
        if code in codes and code not in used:
            total += amounts[codes.index(code)]
            used.append(code)
    return total
