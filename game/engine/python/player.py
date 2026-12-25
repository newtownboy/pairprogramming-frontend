"""플레이어 코드를 돌린다. 섬의 규칙은 모르고, 명령을 host에 넘긴 뒤 답이 올 때까지 멈춰 있는다."""
import builtins
import json
import math
import random
import sys
import types

from pyodide.ffi import run_sync

import explain

OUTPUT_LIMIT = 300
MODULES = {
    "math", "random", "collections", "itertools", "functools", "heapq", "bisect", "operator",
    "string", "statistics", "copy", "typing", "dataclasses", "fractions", "decimal",
}
HIDDEN = {"open", "input", "breakpoint", "help", "exit", "quit", "copyright", "credits", "license"}

_events = sys.monitoring.events
_TOOL = sys.monitoring.PROFILER_ID


class Stop(BaseException):
    """새 코드로 바꾸거나 멈출 때"""


class Refused(Exception):
    """섬이 받아 주지 않은 명령. 메시지를 그대로 보여 준다."""


class Stuck(BaseException):
    """명령 없이 너무 오래 돈다."""


class Run:
    def __init__(self, robot, host, line_limit):
        self.robot, self.host, self.line_limit = robot, host, line_limit
        self.file = f"<robot {robot}>"
        self.lines = 0
        # 지난 명령 뒤로 지나온 줄. lines는 한 줄 안에서 되풀이한 것도 센다.
        self.passed = 0
        self.stopped = False
        self.space = {}
        self.given = {}


_runs = {}


def _on_line(code, _):
    run = _runs.get(code.co_filename)
    if run:
        run.passed += 1
    _on_jump(code)


def _on_jump(code, *_):
    run = _runs.get(code.co_filename)
    if not run:
        return
    # except:로 삼켜도 다음 줄에서 다시 멈춘다.
    if run.stopped:
        raise Stop
    run.lines += 1
    if run.lines > run.line_limit:
        raise Stuck


sys.monitoring.use_tool_id(_TOOL, "island")
sys.monitoring.register_callback(_TOOL, _events.LINE, _on_line)
sys.monitoring.register_callback(_TOOL, _events.JUMP, _on_jump)


def _watch(code):
    sys.monitoring.set_local_events(_TOOL, code, _events.LINE | _events.JUMP)
    for value in code.co_consts:
        if isinstance(value, types.CodeType):
            _watch(value)


def _import(name, globals=None, locals=None, fromlist=(), level=0):
    if level or name.split(".")[0] not in MODULES:
        raise ImportError(name)
    return builtins.__import__(name, globals, locals, fromlist, level)


def _safe_builtins(run):
    space = {name: value for name, value in vars(builtins).items() if name not in HIDDEN}
    space["__import__"] = _import

    def say(*values, sep=" ", end="\n", file=None, flush=False):
        text = ((" " if sep is None else sep).join(map(str, values)))[:OUTPUT_LIMIT]
        run.host.say(run.robot, text)

    def no_input(*_):
        raise explain.NoInput("input() is not available")

    space["print"], space["input"] = say, no_input
    return space


def _plain(value):
    """섬에 보낼 값. 섬이 모르는 값은 글자로 바꿔 보내고, 섬이 알맞게 거절한다."""
    if value is None or type(value) in (bool, str):
        return value
    if type(value) is int:
        return value if abs(value) < 2**53 else "너무 큰 수"
    if type(value) is float and math.isfinite(value):
        return int(value) if value.is_integer() and abs(value) < 2**53 else value
    return [type(value).__name__]


def _command(run, name):
    def call(*args):
        if run.stopped:
            raise Stop
        answer = run.host.command(run.robot, name, json.dumps([_plain(value) for value in args]), _line(run), run.passed)
        # JSPI가 없는 브라우저에서는 host가 답이 올 때까지 멈춰 있다가 글자를 바로 준다.
        answer = json.loads(answer if isinstance(answer, str) else run_sync(answer))
        run.lines = run.passed = 0
        if "stop" in answer:
            run.stopped = True
            raise Stop
        if "refused" in answer:
            raise Refused(answer["refused"])
        if "tuples" in answer:
            return [tuple(each) for each in answer["tuples"]]
        return answer.get("value")

    call.__name__ = name
    return call


def _line(run):
    frame = sys._getframe()
    while frame and frame.f_code.co_filename != run.file:
        frame = frame.f_back
    return frame.f_lineno if frame else None


def _error_line(error, file):
    line, trace = None, error.__traceback__
    while trace:
        if trace.tb_frame.f_code.co_filename == file:
            line = trace.tb_lineno
        trace = trace.tb_next
    return line


def _problem(line, message, detail=""):
    return json.dumps({"line": line, "message": message, "detail": detail}, ensure_ascii=False)


def update(robot, values):
    """밭이 넓어지면 도는 중인 코드의 width, height도 바꾼다. 플레이어가 직접 바꾼 값은 두고."""
    run = _runs.get(f"<robot {robot}>")
    if not run:
        return
    for name, value in json.loads(values).items():
        if run.space.get(name) == run.given.get(name):
            run.space[name] = value
        run.given[name] = value


def check(source):
    """돌리기 전에 읽을 수 있는 코드인지 본다. 괜찮으면 None"""
    try:
        compile(source, "<check>", "exec")
    except SyntaxError as error:
        return _problem(error.lineno, explain.syntax(error), error.msg)
    except (ValueError, RecursionError, MemoryError) as error:
        return _problem(None, "읽을 수 없는 코드예요. 이상한 글자나 너무 깊은 괄호가 있는지 봐 주세요.", str(error))


def _bare(source, names):
    """괄호를 빼서 아무 일도 하지 않은 명령. 없으면 None"""
    found = explain.bare_command(source, names)
    return found and _problem(*found)


def play(robot, source, commands, values, seed, line_limit, host):
    """끝나면 None(다 돌았음), "stop", 또는 오류를 담은 JSON을 돌려준다. check를 통과한 코드만 받는다."""
    run = Run(robot, host, line_limit)
    code = compile(source, run.file, "exec")
    _runs[run.file] = run
    _watch(code)
    run.given = json.loads(values)
    names = json.loads(commands)
    run.space.update({"__name__": "__main__", "__builtins__": _safe_builtins(run), **run.given})
    run.space.update({name: _command(run, name) for name in names})
    random.seed(seed)
    try:
        exec(code, run.space)
    except Stop:
        return "stop"
    except Stuck as error:
        return _bare(source, names) or _problem(_error_line(error, run.file), explain.stuck(names))
    except Refused as error:
        return _problem(_error_line(error, run.file), str(error))
    except BaseException as error:
        if run.stopped:
            return "stop"
        return _problem(_error_line(error, run.file), explain.runtime(error, [*names, *run.given, *run.space, *vars(builtins)]),
                        f"{type(error).__name__}: {error}"[:300])
    return "stop" if run.stopped else _bare(source, names)
