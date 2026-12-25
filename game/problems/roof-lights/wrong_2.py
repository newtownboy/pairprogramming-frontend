def solution(heights):
    waiting = []
    total = 0
    for i, height in enumerate(heights):
        while waiting and heights[waiting[-1]] <= height:
            total += i - waiting.pop()
        waiting.append(i)
    return total + sum(len(heights) - 1 - i for i in waiting)
