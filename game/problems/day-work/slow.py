# 사람마다 남은 일감을 처음부터 끝까지 본다
def solution(people, jobs):
    left = [tuple(job) for job in jobs]
    total = 0
    for person in sorted(people):
        best = None
        for job in left:
            if job[0] <= person and (best is None or job[1] > best[1]):
                best = job
        if best is not None:
            left.remove(best)
            total += best[1]
    return total
