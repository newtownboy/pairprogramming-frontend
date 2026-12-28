"""섬의 코드를 복사한 섬에서 돌리며 줄마다 모습을 남긴다. 이름과 명령의 제한은 섬(player.py)과 같다."""
import json
import random
import sys

import explain
import player
import tracer

STEPS = 200
TOP = "<module>"


class IslandTracer(tracer.Tracer):
    """함수 밖의 줄도 따라가고, 줄마다 명령으로 일어난 일을 붙인다."""
    most = STEPS

    def __init__(self, code, printed, emit, run):
        super().__init__(code, printed, emit)
        self.run = run

    def halt(self, reason):
        # 플레이어의 except가 삼켜도 다음 줄에서 다시 멈춘다.
        self.run.stopped = True
        # 느린 PC에서 시간이 다 된 것은 끝나지 않는 반복이 아니다.
        super().halt("steps" if reason == "time" and self.events <= tracer.EVENTS and self.steps > 20 else reason)

    def skips(self, code):
        return code.co_name.startswith("<") and code.co_name != TOP

    def env(self, frame):
        found = super().env(frame)
        used = frame.f_code.co_names
        return found if frame.f_code.co_name != TOP else {name: value for name, value in found.items() if name in used and not name.startswith("__")}

    def step(self, frame, line, spots, more=None):
        if frame.f_code.co_name == TOP and more and "kind" in more:
            if more["kind"] == "call":
                return
            more = None
        news = self.run.host.news()
        super().step(frame, line, spots, {**(more or {}), **(json.loads(news) if news else {})})


def rehearse(source, host, emit):
    """단계마다 emit(JSON)을 부르고, 끝난 까닭을 JSON으로 돌려준다."""
    def end(kind, problem=None):
        return json.dumps({"end": kind, **(json.loads(problem) if problem else {})}, ensure_ascii=False)

    unreadable = player.check(source)
    if unreadable:
        return end("error", unreadable)
    code = compile(source, tracer.FILE, "exec")
    run = player.Run(0, host, host.lineLimit)
    run.file = tracer.FILE
    printed = tracer.Printed()
    watch = IslandTracer(tracer.Code(tracer.ast.parse(source)), printed, emit, run)
    names, values = json.loads(host.commands()), json.loads(host.values())
    space = {"__name__": "__main__", "__builtins__": {**player._safe_builtins(run), "print": printed.print}, **values}
    space.update({name: player._command(run, name) for name in names})
    player._runs[run.file] = run
    player._watch(code)
    random.seed(host.seed)
    try:
        sys.settrace(watch)
        try:
            exec(code, space)
        finally:
            sys.settrace(None)
        if not watch.reason:
            bare = player._bare(source, names)
            return end("error" if bare else "done", bare)
    except (tracer.Stop, player.Stop):
        pass
    except player.Stuck as error:
        return end("error", player._problem(player._error_line(error, run.file), explain.stuck(names)))
    except player.Refused as error:
        return end("error", player._problem(player._error_line(error, run.file), str(error)))
    except BaseException as error:
        if not watch.reason:
            return end("error", player._problem(player._error_line(error, run.file), explain.runtime(error, [*names, *space, *vars(player.builtins)])))
    finally:
        del player._runs[run.file]
    return end(watch.reason)
