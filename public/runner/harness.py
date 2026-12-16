# Runs the user's code, then each test in a copy of its namespace.
# Results go back one at a time through report(json_string), so a run that
# is stopped for taking too long still shows the tests that finished.
import io
import json
import sys
import traceback


def _where(exc, files):
    for frame in reversed(traceback.extract_tb(exc.__traceback__)):
        if frame.filename in files:
            return frame
    return None


def _describe(exc, test_name, test_src):
    if isinstance(exc, AssertionError):
        frame = _where(exc, {"<test>"})
        line = ""
        if frame is not None and frame.lineno:
            lines = test_src.splitlines()
            if 0 < frame.lineno <= len(lines):
                line = lines[frame.lineno - 1].strip()
        detail = f": {exc}" if str(exc) else ""
        return f"Assertion failed{detail}" + (f" -> {line}" if line else "")
    frame = _where(exc, {"solution.py"})
    where = f" (your code, line {frame.lineno})" if frame is not None else ""
    return f"{type(exc).__name__}: {exc}{where}"


def run_all(user_code, tests_json, report):
    tests = json.loads(tests_json)
    out = io.StringIO()
    real_stdout = sys.stdout
    sys.stdout = out
    try:
        ns = {"__name__": "__main__"}
        try:
            exec(compile(user_code, "solution.py", "exec"), ns)
        except BaseException as exc:  # noqa: BLE001 - report anything the user's code raises
            report(json.dumps({"type": "compile", "error": _describe(exc, "", "")}))
            return
        for test in tests:
            local = dict(ns)
            try:
                exec(compile(test["code"], "<test>", "exec"), local)
                report(json.dumps({"type": "test", "name": test["name"], "part": test["part"], "passed": True}))
            except BaseException as exc:  # noqa: BLE001
                report(json.dumps({
                    "type": "test",
                    "name": test["name"],
                    "part": test["part"],
                    "passed": False,
                    "error": _describe(exc, test["name"], test["code"]),
                }))
    finally:
        sys.stdout = real_stdout
        report(json.dumps({"type": "stdout", "text": out.getvalue()[-4000:]}))
