def solution(sales, d):
    count = 0
    for row in sales:
        most, least = max(row), min(row)
        for sold in row:
            if sold == most and sold - least >= d:
                count += 1
    return count
