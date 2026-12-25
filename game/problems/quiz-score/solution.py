def solution(teams, answers):
    scores = [0] * teams
    streaks = [0] * teams
    for team, right in answers:
        i = team - 1
        if right:
            streaks[i] += 1
            scores[i] += 5 + 5 * min(streaks[i], 3)
        else:
            streaks[i] = 0
            scores[i] = max(0, scores[i] - 7)
    return scores
