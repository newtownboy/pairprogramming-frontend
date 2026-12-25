"""편지로 온 문제를 채점한다. 순서는 problems/README.md의 채점과 같다."""
import json
import time


def _space(source, name):
    space = {"__name__": name}
    exec(compile(source, name, "exec"), space)
    return space


def judge(source, function, examples, files, begin, only_examples=False):
    """begin(번호, 전체, 제한 초)을 케이스마다 부른다. 바깥에서 그 시간이 지나면 Worker를 끝낸다. only_examples면 예시까지만 본다."""
    import explain
    files, examples = json.loads(files), json.loads(examples)
    cases = _space(files["cases.py"], "cases")
    good = _space(files["solution.py"], "answer")[function]
    begin(0, 0, 5)
    try:
        code = compile(source, "<my code>", "exec")
    except SyntaxError as error:
        return _answer("error", line=error.lineno, message=explain.syntax(error))
    hidden = False
    space = {"__name__": "solution", "print": lambda *a, **k: None}
    try:
        exec(code, space)
        solve = space.get(function)
        if not callable(solve):
            return _answer("error", message=f"{function} 함수를 찾지 못했어요. 이름을 바꾸지 않았는지 봐 주세요.")
        for i, each in enumerate(examples, 1):
            got = cases["call"](solve, each["args"])
            if not cases["same_answer"](got, each["expected"]):
                return _answer("wrong", message=f"예시 {i}의 답이 달라요. 나온 답: {repr(got)[:80]}, 맞는 답: {json.dumps(each['expected'], ensure_ascii=False)}")
        if only_examples:
            return _answer("pass", message=f"예시 {len(examples)}개가 모두 맞아요.")
        hidden = True
        inputs = cases["build_cases"](_space(files["generate.py"], "generate"))
        for i, (name, args) in enumerate(inputs, 1):
            began = time.perf_counter()
            expected = cases["call"](good, args)
            limit = cases["time_limit"](time.perf_counter() - began)
            begin(i, len(inputs), limit)
            began = time.perf_counter()
            got = cases["call"](solve, args)
            if time.perf_counter() - began > limit:
                return _answer("slow", message="큰 입력에서 시간이 넘었어요. 같은 것을 여러 번 찾고 있지 않은지 보세요.")
            if not cases["same_answer"](got, expected):
                return _answer("wrong", message=f"예시는 맞았는데 다른 입력에서 답이 달라요. ({i}/{len(inputs)}번째 확인)", hidden=True)
    except BaseException as error:
        line, trace = None, error.__traceback__
        while trace:
            if trace.tb_frame.f_code.co_filename == "<my code>":
                line = trace.tb_lineno
            trace = trace.tb_next
        return _answer("error", line=line, message=explain.runtime(error, list(space)), hidden=hidden)
    return _answer("pass", message=f"예시와 확인 {len(inputs)}개를 모두 통과했어요!")


def _answer(verdict, line=None, message="", hidden=False):
    """hidden: 예시는 모두 맞고 다른 입력에서 막혔는지"""
    return json.dumps({"verdict": verdict, "line": line, "message": message, "hidden": hidden}, ensure_ascii=False)
