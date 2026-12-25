def solution(songs):
    # 가락마다 (마지막 노래, 부른 사람, 그 사람이 아닌 사람이 부른 마지막 노래)
    heard = {}
    answer = []
    for number, (singer, *notes) in enumerate(songs, 1):
        tune = tuple(b - a for a, b in zip(notes, notes[1:]))
        last, who, other = heard.get((len(notes), tune), (0, 0, 0))
        found = other if who == singer else last
        answer.append(found)
        heard[len(notes), tune] = (number, singer, found)
    return answer
