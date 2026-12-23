"""채점할 입력을 만들고 답을 비교한다. 화면(브라우저)과 check.py가 같이 쓴다."""
import copy

SMALL_COUNT = 30
LARGE_COUNT = 2
MIN_LIMIT_SEC = 1.0
LIMIT_RATIO = 10


def build_cases(generator, seed=1):
    """[(이름, 인자 목록)]. generator는 generate.py를 실행한 이름 공간(dict)."""
    cases = [(f"edge-{i}", args) for i, args in enumerate(generator["edge_cases"](), 1)]
    for size, count in (("small", SMALL_COUNT), ("large", LARGE_COUNT)):
        for i in range(1, count + 1):
            cases.append((f"{size}-{i}", generator["generate"](seed * 1000 + i, size)))
    return cases


def time_limit(good_seconds):
    """케이스 하나의 시간 제한. PC마다 속도가 달라 좋은 풀이를 같은 곳에서 잰 값으로 정한다."""
    return max(MIN_LIMIT_SEC, good_seconds * LIMIT_RATIO)


def call(solution, args):
    """풀이가 입력을 고쳐도 다음 실행에 남지 않게 복사해서 넘긴다."""
    return solution(*copy.deepcopy(args))


def same_answer(actual, expected):
    """값과 자료형이 모두 같아야 정답. True와 1, 1.0과 1은 다르다."""
    if type(actual) is not type(expected):
        return False
    if isinstance(expected, list):
        return len(actual) == len(expected) and all(map(same_answer, actual, expected))
    return actual == expected
