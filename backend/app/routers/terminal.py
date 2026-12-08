import os
import subprocess
import sys
import tempfile
import threading
import uuid
from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(prefix="/api", tags=["interactive-terminal"])

SESSIONS: dict[str, dict] = {}
LOCK = threading.Lock()


class StartSessionReq(BaseModel):
    code: str


class InputSessionReq(BaseModel):
    session_id: str
    line: str


def _reader_thread(session_id: str, proc: subprocess.Popen):
    while True:
        ch = proc.stdout.read(1)
        if not ch:
            break
        with LOCK:
            if session_id in SESSIONS:
                SESSIONS[session_id]["output"] += ch
    proc.wait()
    with LOCK:
        if session_id in SESSIONS:
            SESSIONS[session_id]["done"] = True
            SESSIONS[session_id]["returncode"] = proc.returncode


@router.post("/terminal/start")
def start_terminal(req: StartSessionReq):
    tmp = tempfile.NamedTemporaryFile("w", suffix=".py", delete=False, encoding="utf-8")
    tmp.write(req.code)
    tmp.close()

    env = os.environ.copy()
    env["PYTHONUNBUFFERED"] = "1"

    proc = subprocess.Popen(
        [sys.executable, "-u", tmp.name],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
        env=env,
    )

    session_id = str(uuid.uuid4())
    with LOCK:
        SESSIONS[session_id] = {
            "proc": proc,
            "file": tmp.name,
            "output": "",
            "done": False,
            "returncode": None,
        }

    threading.Thread(target=_reader_thread, args=(session_id, proc), daemon=True).start()
    return {"session_id": session_id}


@router.post("/terminal/input")
def send_terminal_input(req: InputSessionReq):
    with LOCK:
        sess = SESSIONS.get(req.session_id)
    if not sess:
        return {"error": "Session not found", "done": True}

    proc: subprocess.Popen = sess["proc"]
    if proc.poll() is None and proc.stdin:
        try:
            proc.stdin.write(req.line + "\n")
            proc.stdin.flush()
        except BrokenPipeError:
            pass
    return {"ok": True}


@router.get("/terminal/poll/{session_id}")
def poll_terminal(session_id: str):
    with LOCK:
        sess = SESSIONS.get(session_id)
        if not sess:
            return {"output": "", "done": True}
        out = sess["output"]
        sess["output"] = ""
        done = sess["done"]
        rc = sess["returncode"]
        if done:
            try:
                os.remove(sess["file"])
            except OSError:
                pass
            SESSIONS.pop(session_id, None)
    return {"output": out, "done": done, "returncode": rc}