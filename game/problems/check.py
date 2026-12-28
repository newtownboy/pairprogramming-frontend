"""문제 검사 도구. 표준 파이썬만 쓴다.

py -I check.py              모든 문제
py -I check.py 문제이름 ...  고른 문제만
py -I check.py --ci         속도를 모르는 기계에서. 시간은 초가 아니라 배수로만 판정한다
"""
import inspect
import json
import re
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))

from cases import LIMIT_RATIO, build_cases, call, same_answer, time_limit  # noqa: E402

TYPES = ("grid", "hash", "bfs", "greedy", "dp", "code", "stack", "search")
PURPOSES = {"practice": 2, "day0": 1, "day7": 1}  # 연습은 이보다 많아도 된다
MOCK_LEVELS = [1, 2, 2, 3]  # 모의고사 한 벌의 난이도. 쉬움 하나, 보통 둘, 어려움 하나
MOCK_MINUTES = 120  # 한 벌의 풀이 시간을 더한 값은 이만큼까지
WRONG_FILES = ("wrong_1.py", "wrong_2.py")
CODE_FILES = ("solution.py", "slow.py") + WRONG_FILES
FILES = CODE_FILES + ("statement.md", "problem.json", "hidden.json", "generate.py")
PUBLIC_KEYS = {"id", "version", "title", "function", "params", "returns", "solve_minutes", "examples"}
HIDDEN_KEYS = {"type", "purpose", "hints", "mistakes"}
MOCK_KEYS = {"set", "level"}  # 모의고사 문제에만 있다. 몇째 벌인지와 난이도
# "밝힙니다"의 "힙"은 봐준다
SPOILERS = re.compile(r"해시|딕셔너리|BFS|DFS|너비 우선|깊이 우선|2차원 배열|누적 합|힌트|시간 복잡도|정렬|탐욕|그리디|우선순위 큐|동적 계획|메모이제이션|점화식|스택|힙(?!니)|이분 탐색|이진 탐색|투 포인터|두 포인터", re.I)
CHILD_TIMEOUT_SEC = 60
# CI 기계가 이 PC보다 빠르면 느린 풀이도 1초 안에 끝날 수 있어 배수로만 본다. 잰 값은 가장 작은 것이 70배쯤이다
CI_RATIO = 30
JOBS = 2  # 더 늘리면 서로 느려져 시간 측정이 흔들린다


def load(path):
    """브라우저에서처럼 파일마다 새 이름 공간에서 실행한다."""
    space = {"__name__": path.stem}
    exec(compile(path.read_text(encoding="utf-8"), path.name, "exec"), space)
    return space


def timed(solution, args):
    # 입력 복사 시간은 빼고 잰다
    args = json.loads(json.dumps(args))
    start = time.perf_counter()
    answer = solution(*args)
    return answer, time.perf_counter() - start


def check_files(folder, public, hidden):
    errors = []
    hidden_keys = HIDDEN_KEYS | (MOCK_KEYS if hidden.get("purpose") == "mock" else set())
    for name, data, keys in (("problem.json", public, PUBLIC_KEYS), ("hidden.json", hidden, hidden_keys)):
        if data.keys() - keys:
            errors.append(f"{name}에 모르는 항목: {sorted(data.keys() - keys)}")
        if keys - data.keys():
            errors.append(f"{name}에 빠진 항목: {sorted(keys - data.keys())}")
    if errors:
        return errors
    if public["id"] != folder.name:
        errors.append("id와 폴더 이름이 다름")
    if len(public["examples"]) < 2:
        errors.append("예시가 2개보다 적음")
    if len(hidden["hints"]) != 3 or not all(hidden["hints"]):
        errors.append("힌트는 세 단계(개념, 접근, 예시)여야 함")
    if set(hidden["mistakes"]) != set(WRONG_FILES):
        errors.append("mistakes에 오답 두 개의 설명이 있어야 함")
    for name in ("statement.md", "problem.json"):
        found = SPOILERS.search((folder / name).read_text(encoding="utf-8"))
        if found:
            errors.append(f"{name}에 유형이나 힌트가 보임: {found.group()}")
    return errors


def time_errors(good_sec, base_sec, slow_sec, ci=False):
    """good_sec은 큰 입력 중 가장 오래 걸린 시간, base_sec은 느린 풀이와 같은 입력에서 잰 시간."""
    errors = []
    limit = time_limit(good_sec)
    ratio = slow_sec / max(base_sec, 1e-6)
    need = CI_RATIO if ci else LIMIT_RATIO
    if not ci and slow_sec <= limit:
        errors.append(f"느린 풀이가 제한 안에 끝남({slow_sec:.2f}초, 제한 {limit:.2f}초)")
    if ratio < need:
        errors.append(f"느린 풀이와 좋은 풀이의 차이가 {ratio:.1f}배(필요 {need}배)")
    return errors


def check_problem(folder, ci=False):
    """문제 하나를 검사한다. errors가 비어 있으면 통과."""
    folder = Path(folder)
    report = {"id": folder.name, "errors": []}
    missing = [name for name in FILES if not (folder / name).is_file()]
    if missing:
        report["errors"] = [f"파일이 없음: {', '.join(missing)}"]
        return report
    try:
        public = json.loads((folder / "problem.json").read_text(encoding="utf-8"))
        hidden = json.loads((folder / "hidden.json").read_text(encoding="utf-8"))
        report["errors"] = check_files(folder, public, hidden)
        if not report["errors"]:
            report.update(type=hidden["type"], purpose=hidden["purpose"], solve_minutes=public["solve_minutes"],
                          set=hidden.get("set"), level=hidden.get("level"))
            run_checks(folder, public, report, ci)
    except Exception as error:  # 문제 파일의 어떤 오류든 이 문제의 실패로 남긴다
        report["errors"].append(f"검사 중 오류: {type(error).__name__}: {error}")
    return report


def run_checks(folder, public, report, ci):
    errors = report["errors"]
    codes = {name: load(folder / name)[public["function"]] for name in CODE_FILES}
    names = [p["name"] for p in public["params"]]
    for name, code in codes.items():
        if list(inspect.signature(code).parameters) != names:
            errors.append(f"{name}의 인자가 problem.json과 다름")
    if errors:
        return

    generator = load(folder / "generate.py")
    cases = build_cases(generator)
    if cases != build_cases(generator):
        errors.append("같은 씨앗으로 만든 입력이 서로 다름")
        return
    examples = [(f"예시 {i}", e["args"]) for i, e in enumerate(public["examples"], 1)]
    for name, args in examples + cases:
        if json.loads(json.dumps(args)) != args:
            errors.append(f"{name}: JSON으로 옮길 수 없는 입력")
        try:
            generator["check_input"](*args)
        except AssertionError as error:
            errors.append(f"{name}: 입력 조건에 안 맞음 {error}")
    if errors:
        return

    good = codes["solution.py"]
    for (name, args), example in zip(examples, public["examples"]):
        if not same_answer(call(good, args), example["expected"]):
            errors.append(f"{name}: 풀이의 답이 적힌 답과 다름")

    small = [(name, args) for name, args in cases if not name.startswith("large")]
    large = [(name, args) for name, args in cases if name.startswith("large")]
    expected = {name: call(good, args) for name, args in examples + small}

    distinct = {json.dumps(expected[name]) for name, _ in small if name.startswith("small")}
    if len(distinct) < 4:
        errors.append(f"작은 입력의 답이 한쪽으로 쏠림(서로 다른 답 {len(distinct)}개)")

    for name, args in examples + small:
        if not same_answer(call(codes["slow.py"], args), expected[name]):
            errors.append(f"느린 풀이의 답이 틀림: {name}")
            break

    report["wrong"] = {}
    for file in WRONG_FILES:
        failed = [name for name, args in small if fails(codes[file], args, expected[name])]
        report["wrong"][file] = {"first": failed[0] if failed else None, "count": len(failed), "of": len(small)}
        # 무작위 입력은 씨앗에 따라 달라지므로 고정 입력에서 틀려야 한다
        if not failed or not failed[0].startswith("edge"):
            errors.append(f"{file}이 고정 입력(edge)에서 틀리지 않음")

    good_sec = max(min(timed(good, args)[1] for _ in range(3)) for _, args in large)
    name, args = large[0]
    answer, first_sec = timed(good, args)
    base_sec = min([first_sec] + [timed(good, args)[1] for _ in range(2)])
    slow_answer, slow_sec = timed(codes["slow.py"], args)
    if not same_answer(slow_answer, answer):
        errors.append(f"느린 풀이의 답이 틀림: {name}")
    limit = time_limit(good_sec)
    ratio = slow_sec / max(base_sec, 1e-6)
    report.update(good_ms=round(good_sec * 1000, 1), slow_ms=round(slow_sec * 1000), ratio=round(ratio),
                  limit_ms=round(limit * 1000))
    errors.extend(time_errors(good_sec, base_sec, slow_sec, ci))


def fails(solution, args, expected):
    try:
        return not same_answer(call(solution, args), expected)
    except Exception:
        return True


def check_set(rows):
    """유형마다 연습 2개 이상, 첫날 측정 1개, 7일 뒤 측정 1개가, 모의고사는 벌마다 고르게 짜였는지 본다."""
    errors = []
    for kind in sorted({r["type"] for r in rows} - set(TYPES)):
        errors.append(f"모르는 유형: {kind}")
    for kind in TYPES:
        mine = [r for r in rows if r["type"] == kind]
        for purpose, count in PURPOSES.items():
            found = sum(r["purpose"] == purpose for r in mine)
            if found < count or purpose != "practice" and found > count:
                errors.append(f"{kind}의 {purpose} 문제가 {found}개(필요 {count}개)")
        if len({r["solve_minutes"] for r in mine if r["purpose"] in ("day0", "day7")}) > 1:
            errors.append(f"{kind}의 측정 문제끼리 풀이 시간이 다름")
    for purpose in sorted({r["purpose"] for r in rows} - set(PURPOSES) - {"mock"}):
        errors.append(f"모르는 용도: {purpose}")
    return errors + mock_errors([r for r in rows if r["purpose"] == "mock"])


def mock_errors(rows):
    errors = []
    numbers = sorted({r["set"] for r in rows})
    if numbers != list(range(1, len(numbers) + 1)):
        errors.append(f"모의고사 벌의 번호가 1부터 이어지지 않음: {numbers}")
    for number in numbers:
        mine = [r for r in rows if r["set"] == number]
        if sorted(r["level"] for r in mine) != MOCK_LEVELS:
            errors.append(f"모의고사 {number}벌의 난이도가 {MOCK_LEVELS}이 아님")
        if len({r["type"] for r in mine}) != len(mine):
            errors.append(f"모의고사 {number}벌의 유형이 겹침")
        minutes = sum(r["solve_minutes"] for r in mine)
        if minutes > MOCK_MINUTES:
            errors.append(f"모의고사 {number}벌의 풀이 시간이 {minutes}분({MOCK_MINUTES}분까지)")
    return errors


def check_in_child(folder, ci):
    """풀이가 끝나지 않아도 검사 전체가 멈추지 않게 따로 띄운다."""
    command = [sys.executable, "-I", str(ROOT / "check.py"), "--child", str(folder)] + ["--ci"] * ci
    try:
        done = subprocess.run(command, capture_output=True, encoding="utf-8", timeout=CHILD_TIMEOUT_SEC)
        return json.loads(done.stdout)
    except subprocess.TimeoutExpired:
        return {"id": folder.name, "errors": [f"{CHILD_TIMEOUT_SEC}초 안에 끝나지 않음"]}
    except ValueError:
        return {"id": folder.name, "errors": [f"검사 프로세스가 죽음: {done.stderr[-300:]}"]}


def main(names, ci=False):
    start = time.perf_counter()
    folders = [ROOT / n for n in names] or sorted(p for p in ROOT.iterdir() if p.is_dir() and p.name != "__pycache__")
    with ThreadPoolExecutor(JOBS) as pool:
        reports = list(pool.map(lambda folder: check_in_child(folder, ci), folders))
    for report in reports:
        print(f"{'실패' if report['errors'] else '통과'} {report['id']}")
        if "ratio" in report:
            print(f"     {report['type']}/{report['purpose']}  좋은 풀이 {report['good_ms']}ms, 느린 풀이 "
                  f"{report['slow_ms']}ms({report['ratio']}배), 제한 {report['limit_ms']}ms")
            for file, w in report["wrong"].items():
                print(f"     {file}: {w['first']}에서 처음 틀림, {w['of']}개 중 {w['count']}개 틀림")
        for error in report["errors"]:
            print(f"     - {error}")
    set_errors = [] if names else check_set([r for r in reports if "type" in r])
    for error in set_errors:
        print(f"구성: {error}")
    failed = sum(bool(r["errors"]) for r in reports)
    print(f"문제 {len(reports)}개 중 실패 {failed}개, {time.perf_counter() - start:.1f}초")
    return 1 if failed or set_errors or not reports else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    ci = "--ci" in sys.argv
    names = [arg for arg in sys.argv[1:] if arg != "--ci"]
    if names[:1] == ["--child"]:
        print(json.dumps(check_problem(names[1], ci), ensure_ascii=False))
    else:
        sys.exit(main(names, ci))
