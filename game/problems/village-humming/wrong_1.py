def solution(songs):
    heard = {}
    answer = []
    for number, (singer, *notes) in enumerate(songs, 1):
        tune = tuple(b - a for a, b in zip([notes[0]] + notes, notes))
        last, who = heard.get(tune, (0, 0))
        answer.append(0 if who == singer else last)
        heard[tune] = (number, singer)
    return answer
