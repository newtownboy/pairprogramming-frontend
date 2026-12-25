# 팀마다 기록 전체를 훑는다
def solution(teams, answers):
    scores = []
    for wanted in range(1, teams + 1):
        score = streak = 0
        for team, right in answers:
            if team != wanted:
                continue
            if right:
                streak += 1
                score += 5 + 5 * min(streak, 3)
            else:
                streak = 0
                score = max(0, score - 7)
        scores.append(score)
    return scores
