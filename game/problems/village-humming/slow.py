# 노래마다 앞의 노래를 하나씩 거슬러 살핀다
def solution(songs):
    answer = []
    for i in range(len(songs)):
        mine = songs[i]
        found = 0
        for j in range(i - 1, -1, -1):
            song = songs[j]
            if song[0] == mine[0] or len(song) != len(mine):
                continue
            up = song[1] - mine[1]
            for k in range(2, len(mine)):
                if song[k] - mine[k] != up:
                    break
            else:
                found = j + 1
                break
        answer.append(found)
    return answer
