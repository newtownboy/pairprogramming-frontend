def solution(teams, answers):
    scores = [0] * teams
    last = streak = 0
    for team, right in answers:
        if team != last:
            last, streak = team, 0
        if right:
            streak += 1
            scores[team - 1] += 5 + 5 * min(streak, 3)
        else:
            streak = 0
            scores[team - 1] = max(0, scores[team - 1] - 7)
    return scores
