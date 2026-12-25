# 하룻밤씩 늘려 본다
def solution(lanterns, spare):
    nights = 0
    while True:
        need = 0
        for oil, burn in lanterns:
            short = burn * (nights + 1) - oil
            if short > 0:
                need += short
        if need > spare:
            return nights
        nights += 1
