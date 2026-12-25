def solution(people, jobs):
    best_jobs = sorted(jobs, key=lambda job: -job[1])[:len(people)]
    total = 0
    left = sorted(people)
    for grade, pay in best_jobs:
        for i, person in enumerate(left):
            if person >= grade:
                total += pay
                left.pop(i)
                break
    return total
