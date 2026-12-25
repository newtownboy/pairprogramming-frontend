def solution(songs):
    heard = {}
    answer = []
    for number, (singer, *notes) in enumerate(songs, 1):
        tune = tuple(notes)
        last, who, other = heard.get(tune, (0, 0, 0))
        found = other if who == singer else last
        answer.append(found)
        heard[tune] = (number, singer, found)
    return answer
