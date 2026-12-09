import os
import sys
import json
import subprocess
import tempfile
import threading
import time
import uuid
from datetime import datetime, date, timedelta
from typing import Dict, Any, List
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import engine, Base, get_db, create_automatic_backup, run_schema_migrations, BACKUP_DIR
from app.models import User, SubtopicProgress, StudySession, ProjectRecord, CodingPracticeRecord, LearnerSettings
from app.schemas import (
    RegisterRequest,
    LoginRequest,
    AuthResponse,
    SubtopicProgressUpdate,
    PythonExecuteRequest,
    StudySessionCreate,
    ProjectRecordUpdate,
    CodingPracticeUpdate,
    SettingsUpdate,
    RestorePayload,
)
from app.auth import hash_password, verify_password, create_access_token, get_current_user
from app.tier_planner import classify_priority_tier, compute_study_capacity, adjust_workload_by_tier

Base.metadata.create_all(bind=engine)
run_schema_migrations()

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "*").split(",")
    if origin.strip()
]

app = FastAPI(title="MY ML JOURNEY API", version="3.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
with open(os.path.join(DATA_DIR, "roadmap.json"), "r", encoding="utf-8") as f:
    ROADMAP_DATA = json.load(f)
with open(os.path.join(DATA_DIR, "reactjs_roadmap.json"), "r", encoding="utf-8") as f:
    REACTJS_ROADMAP_DATA = json.load(f)
with open(os.path.join(DATA_DIR, "projects.json"), "r", encoding="utf-8") as f:
    PROJECTS_DATA = json.load(f)
with open(os.path.join(DATA_DIR, "coding_practice.json"), "r", encoding="utf-8") as f:
    CODING_PRACTICE_DATA = json.load(f)


def infer_visualizer_type(phase_id: str, topic_id: str, title: str) -> str | None:
    t = title.lower()
    if topic_id in ("p01-s01-t04", "p01-s02-t05"):
        return "loops_functions"
    if topic_id in ("p01-s02-t06", "p02-s01-t01", "p02-s01-t02", "p03-s01-t01"):
        return "arrays_matrices"
    if topic_id in ("p02-s02-t01", "p05-s01-t01", "p06-s01-t01") or "gradient" in t or "regression" in t or "convex" in t:
        return "gradient_descent"
    if "autograd" in t or "computational graph" in t or "chain rule" in t or "backprop" in t:
        return "backpropagation"
    if any(k in t for k in ("optimizer", "sgd", "adam", "loss function", "dropout", "batchnorm", "dataloader", "training")):
        return "nn_training"
    if phase_id in ("phase-08", "phase-09") or "perceptron" in t or "attention" in t or "transformer" in t or "cnn" in t:
        return "neural_networks"
    if topic_id == "p06-s02-t01" or "tree" in t or "forest" in t or "boosting" in t or "gini" in t or "entropy" in t:
        return "decision_trees"
    if topic_id == "p06-s02-t02" or "cluster" in t or "k-means" in t or "dbscan" in t or "anomaly" in t:
        return "clustering"
    return None


SUBTOPIC_INDEX: Dict[str, Dict[str, Any]] = {}
ORDERED_SUBTOPICS: List[Dict[str, Any]] = []


def _index_roadmap(roadmap_obj: Dict[str, Any], collect_ordered: bool = False):
    track_list: List[Dict[str, Any]] = []
    for phase in roadmap_obj["phases"]:
        for stage in phase["stages"]:
            for topic in stage["topics"]:
                topic_yt_url = topic.get("youtube_url") or topic.get("video_url") or ""
                topic_yt_title = topic.get("youtube_title") or topic.get("title") or ""
                topic_docs_url = topic.get("docs_url") or ""
                topic_docs_title = topic.get("docs_title") or f"{topic.get('title', 'Topic')} Documentation"
                for sub in topic["subtopics"]:
                    vis = sub.get("visualizer_type") or infer_visualizer_type(phase["id"], topic["id"], sub["title"])
                    sub["visualizer_type"] = vis
                    tier = classify_priority_tier(sub["title"], sub.get("priority_tier"))
                    sub["priority_tier"] = tier
                    est_hours = sub.get("estimated_hours") if sub.get("estimated_hours") is not None else 3.0
                    sub["estimated_hours"] = est_hours
                    difficulty = sub.get("difficulty_level") or (
                        "Beginner" if tier == 1 else ("Intermediate" if tier == 2 else "Advanced")
                    )
                    sub["difficulty_level"] = difficulty
                    criteria = sub.get("completion_criteria") or [
                        f"Implement working code examples for {sub['title']} without copy-pasting.",
                        "Pass verification exercises and explain trade-offs aloud.",
                    ]
                    sub["completion_criteria"] = criteria

                    yt_url = sub.get("youtube_url") or sub.get("video_url") or topic_yt_url
                    yt_title = sub.get("youtube_title") or topic_yt_title
                    docs_url = sub.get("docs_url") or topic_docs_url
                    docs_title = sub.get("docs_title") or topic_docs_title
                    entry = {
                        **sub,
                        "visualizer_type": vis,
                        "priority_tier": tier,
                        "estimated_hours": est_hours,
                        "difficulty_level": difficulty,
                        "completion_criteria": criteria,
                        "youtube_url": yt_url,
                        "youtube_title": yt_title,
                        "docs_url": docs_url,
                        "docs_title": docs_title,
                        "phase_id": phase["id"],
                        "phase_number": phase["number"],
                        "phase_title": phase["title"],
                        "stage_id": stage["id"],
                        "stage_title": stage["title"],
                        "topic_id": topic["id"],
                        "topic_title": topic["title"],
                    }
                    SUBTOPIC_INDEX[sub["id"]] = entry
                    track_list.append(entry)
                    if collect_ordered:
                        ORDERED_SUBTOPICS.append(entry)

    for idx, item in enumerate(track_list):
        item["prev_subtopic_id"] = track_list[idx - 1]["id"] if idx > 0 else None
        item["next_subtopic_id"] = track_list[idx + 1]["id"] if idx < len(track_list) - 1 else None
        item["global_index"] = idx + 1
        item["total_count"] = len(track_list)


_index_roadmap(ROADMAP_DATA, collect_ordered=True)
_index_roadmap(REACTJS_ROADMAP_DATA, collect_ordered=False)


def ensure_user_seeded(db: Session, user_id: int):
    if not db.query(LearnerSettings).filter(LearnerSettings.user_id == user_id).first():
        db.add(LearnerSettings(user_id=user_id))
    existing_projects = {
        p.project_id for p in db.query(ProjectRecord).filter(ProjectRecord.user_id == user_id).all()
    }
    for proj in PROJECTS_DATA:
        if proj["id"] not in existing_projects:
            db.add(ProjectRecord(user_id=user_id, project_id=proj["id"], status="Not Started"))
    existing_challenges = {
        c.challenge_id for c in db.query(CodingPracticeRecord).filter(CodingPracticeRecord.user_id == user_id).all()
    }
    for ch in CODING_PRACTICE_DATA:
        if ch["id"] not in existing_challenges:
            db.add(
                CodingPracticeRecord(
                    user_id=user_id,
                    challenge_id=ch["id"],
                    completed=False,
                    user_code=ch["starter_code"],
                )
            )
    db.commit()


@app.on_event("startup")
def startup_event():
    create_automatic_backup("startup")


# --- Auth Endpoints ---
@app.post("/api/auth/register", response_model=AuthResponse)
def register_user(payload: RegisterRequest, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    if "@" not in normalized_email or "." not in normalized_email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Enter a valid email address")
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists")

    display_name = (payload.display_name or normalized_email.split("@")[0]).strip()
    user = User(
        email=normalized_email,
        display_name=display_name,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    ensure_user_seeded(db, user.id)
    token = create_access_token(user.id, user.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "display_name": user.display_name},
    }


@app.post("/api/auth/login", response_model=AuthResponse)
def login_user(payload: LoginRequest, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    ensure_user_seeded(db, user.id)
    token = create_access_token(user.id, user.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "display_name": user.display_name},
    }


@app.get("/api/auth/me")
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ensure_user_seeded(db, current_user.id)
    return {
        "id": current_user.id,
        "email": current_user.email,
        "display_name": current_user.display_name,
    }


def build_tier_progress(db: Session, user_id: int) -> Dict[str, Any]:
    rows = {
        r.subtopic_id: r.status
        for r in db.query(SubtopicProgress).filter(SubtopicProgress.user_id == user_id).all()
    }
    counts = {1: [0, 0, 0.0, 0.0], 2: [0, 0, 0.0, 0.0], 3: [0, 0, 0.0, 0.0]}
    for sub in ORDERED_SUBTOPICS:
        t = int(sub.get("priority_tier") or 1)
        if t not in counts:
            t = 1
        est = float(sub.get("estimated_hours") or 0.0)
        counts[t][1] += 1
        counts[t][3] += est
        if rows.get(sub["id"]) == "Completed":
            counts[t][0] += 1
            counts[t][2] += est
    return {
        f"tier_{k}": {
            "completed": counts[k][0],
            "total": counts[k][1],
            "pct": round((counts[k][0] / counts[k][1]) * 100, 1) if counts[k][1] else 0.0,
            "completed_hours": round(counts[k][2], 1),
            "total_hours": round(counts[k][3], 1),
        }
        for k in (1, 2, 3)
    }


def compute_hierarchy_progress(
    db: Session,
    user_id: int,
    roadmap_obj: Dict[str, Any] | None = None,
) -> Dict[str, Any]:
    target_roadmap = roadmap_obj or ROADMAP_DATA
    progress_rows = {
        r.subtopic_id: r
        for r in db.query(SubtopicProgress).filter(SubtopicProgress.user_id == user_id).all()
    }
    total_subtopics = sum(
        len(topic["subtopics"])
        for phase in target_roadmap["phases"]
        for stage in phase["stages"]
        for topic in stage["topics"]
    )
    completed_count = in_progress_count = revision_count = bookmarked_count = 0
    phases_summary = []
    for phase in target_roadmap["phases"]:
        p_total = p_completed = 0
        stages_summary = []
        for stage in phase["stages"]:
            s_total = s_completed = 0
            topics_summary = []
            for topic in stage["topics"]:
                t_total = len(topic["subtopics"])
                t_completed = 0
                topic_yt_url = topic.get("youtube_url") or topic.get("video_url") or ""
                topic_yt_title = topic.get("youtube_title") or topic.get("title") or ""
                topic_docs_url = topic.get("docs_url") or ""
                topic_docs_title = topic.get("docs_title") or f"{topic.get('title', 'Topic')} Documentation"
                sub_summaries = []
                for sub in topic["subtopics"]:
                    rec = progress_rows.get(sub["id"])
                    status = rec.status if rec else "Not Started"
                    bookmarked = rec.bookmarked if rec else False
                    if status == "Completed":
                        t_completed += 1
                        completed_count += 1
                    elif status == "In Progress":
                        in_progress_count += 1
                    elif status == "Needs Revision":
                        revision_count += 1
                    if bookmarked:
                        bookmarked_count += 1

                    prereqs = sub.get("prerequisites", [])
                    prereqs_met = all(
                        progress_rows.get(pid) is not None and progress_rows[pid].status == "Completed"
                        for pid in prereqs
                        if pid in SUBTOPIC_INDEX
                    )

                    sub_summaries.append({
                        "id": sub["id"],
                        "title": sub["title"],
                        "visualizer_type": sub.get("visualizer_type"),
                        "youtube_url": sub.get("youtube_url") or sub.get("video_url") or topic_yt_url,
                        "youtube_title": sub.get("youtube_title") or topic_yt_title,
                        "docs_url": sub.get("docs_url") or topic_docs_url,
                        "docs_title": sub.get("docs_title") or topic_docs_title,
                        "status": status,
                        "bookmarked": bookmarked,
                        "time_spent_seconds": rec.time_spent_seconds if rec else 0,
                        "has_notes": bool(rec and rec.notes.strip()),
                        "has_saved_code": bool(rec and rec.saved_code.strip()),
                        "priority_tier": sub.get("priority_tier", 1),
                        "estimated_hours": sub.get("estimated_hours", 3.0),
                        "difficulty_level": sub.get("difficulty_level", "Beginner"),
                        "completion_criteria": sub.get("completion_criteria", []),
                        "prerequisites": prereqs,
                        "prerequisites_met": prereqs_met,
                    })
                t_pct = round((t_completed / t_total) * 100, 1) if t_total else 0.0
                t_status = "Completed" if (t_total > 0 and t_completed == t_total) else ("In Progress" if t_completed > 0 else "Not Started")
                topics_summary.append({
                    "id": topic["id"],
                    "title": topic["title"],
                    "youtube_url": topic_yt_url,
                    "youtube_title": topic_yt_title,
                    "docs_url": topic_docs_url,
                    "docs_title": topic_docs_title,
                    "completed_count": t_completed,
                    "total_count": t_total,
                    "completion_pct": t_pct,
                    "status": t_status,
                    "subtopics": sub_summaries,
                })
                s_total += t_total
                s_completed += t_completed
            s_pct = round((s_completed / s_total) * 100, 1) if s_total else 0.0
            s_status = "Completed" if (s_total > 0 and s_completed == s_total) else ("In Progress" if s_completed > 0 else "Not Started")
            stages_summary.append({
                "id": stage["id"],
                "title": stage["title"],
                "completed_count": s_completed,
                "total_count": s_total,
                "completion_pct": s_pct,
                "status": s_status,
                "topics": topics_summary,
            })
            p_total += s_total
            p_completed += s_completed
        p_pct = round((p_completed / p_total) * 100, 1) if p_total else 0.0
        p_status = "Completed" if (p_total > 0 and p_completed == p_total) else ("In Progress" if p_completed > 0 else "Not Started")
        phases_summary.append({
            "id": phase["id"],
            "number": phase["number"],
            "title": phase["title"],
            "description": phase["description"],
            "completed_count": p_completed,
            "total_count": p_total,
            "completion_pct": p_pct,
            "status": p_status,
            "stages": stages_summary,
        })
    overall_pct = round((completed_count / total_subtopics) * 100, 1) if total_subtopics else 0.0
    return {
        "meta": target_roadmap["meta"],
        "overall": {
            "completed_subtopics": completed_count,
            "in_progress_subtopics": in_progress_count,
            "revision_subtopics": revision_count,
            "bookmarked_subtopics": bookmarked_count,
            "pending_subtopics": total_subtopics - completed_count,
            "total_subtopics": total_subtopics,
            "completion_pct": overall_pct,
        },
        "tier_progress": build_tier_progress(db, user_id),
        "phases": phases_summary,
    }


@app.get("/api/health")
def health_check():
    return {"status": "healthy", "app": "MY ML JOURNEY", "total_subtopics": len(ORDERED_SUBTOPICS)}


@app.post("/api/execute-python")
def execute_python_local(payload: PythonExecuteRequest, _user: User = Depends(get_current_user)):
    start = time.perf_counter()
    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False, encoding="utf-8") as tmp:
        tmp.write(payload.code)
        tmp_path = tmp.name
    try:
        proc = subprocess.run(
            [sys.executable, "-I", tmp_path],
            input=payload.stdin_input or "",
            capture_output=True,
            text=True,
            timeout=10,
        )
        elapsed_ms = round((time.perf_counter() - start) * 1000, 1)
        return {
            "stdout": proc.stdout,
            "stderr": proc.stderr,
            "exit_code": proc.returncode,
            "execution_time_ms": elapsed_ms,
            "runtime": f"Local Python ({sys.version.split()[0]})",
        }
    except subprocess.TimeoutExpired:
        return {
            "stdout": "",
            "stderr": "TimeoutError: Execution exceeded 10 seconds limit.",
            "exit_code": 124,
            "execution_time_ms": 10000.0,
            "runtime": "Local Python",
        }
    finally:
        try:
            os.remove(tmp_path)
        except OSError:
            pass


# --- Interactive VS Code-style Terminal Sessions ---
TERMINAL_SESSIONS: Dict[str, Dict[str, Any]] = {}
TERMINAL_LOCK = threading.Lock()


class TerminalStartRequest(BaseModel):
    code: str


class TerminalInputRequest(BaseModel):
    session_id: str
    line: str


def _terminal_reader(session_id: str, proc: subprocess.Popen):
    try:
        while proc.stdout:
            ch = proc.stdout.read(1)
            if not ch:
                break
            with TERMINAL_LOCK:
                if session_id in TERMINAL_SESSIONS:
                    TERMINAL_SESSIONS[session_id]["output"] += ch
    finally:
        proc.wait()
        with TERMINAL_LOCK:
            if session_id in TERMINAL_SESSIONS:
                TERMINAL_SESSIONS[session_id]["done"] = True
                TERMINAL_SESSIONS[session_id]["returncode"] = proc.returncode


@app.post("/api/terminal/start")
def terminal_start(payload: TerminalStartRequest, _user: User = Depends(get_current_user)):
    tmp = tempfile.NamedTemporaryFile("w", suffix=".py", delete=False, encoding="utf-8")
    tmp.write(payload.code)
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
    with TERMINAL_LOCK:
        TERMINAL_SESSIONS[session_id] = {
            "proc": proc,
            "file": tmp.name,
            "output": "",
            "done": False,
            "returncode": None,
        }

    threading.Thread(target=_terminal_reader, args=(session_id, proc), daemon=True).start()
    return {"session_id": session_id}


@app.post("/api/terminal/input")
def terminal_input(payload: TerminalInputRequest, _user: User = Depends(get_current_user)):
    with TERMINAL_LOCK:
        sess = TERMINAL_SESSIONS.get(payload.session_id)
    if not sess:
        return {"error": "Session not found", "done": True}

    proc: subprocess.Popen = sess["proc"]
    if proc.poll() is None and proc.stdin:
        try:
            proc.stdin.write(payload.line + "\n")
            proc.stdin.flush()
        except BrokenPipeError:
            pass
    return {"ok": True}


@app.get("/api/terminal/poll/{session_id}")
def terminal_poll(session_id: str, _user: User = Depends(get_current_user)):
    with TERMINAL_LOCK:
        sess = TERMINAL_SESSIONS.get(session_id)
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
            TERMINAL_SESSIONS.pop(session_id, None)
    return {"output": out, "done": done, "returncode": rc}


@app.get("/api/roadmap")
def get_roadmap(
    track: str = "ml",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_user_seeded(db, current_user.id)
    selected = REACTJS_ROADMAP_DATA if track.strip().lower() in ("react", "reactjs") else ROADMAP_DATA
    return compute_hierarchy_progress(db, current_user.id, selected)


@app.get("/api/roadmaps/reactjs")
def get_reactjs_roadmap(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_user_seeded(db, current_user.id)
    return compute_hierarchy_progress(db, current_user.id, REACTJS_ROADMAP_DATA)


@app.get("/api/workload-plan")
def get_workload_plan(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_user_seeded(db, current_user.id)
    settings = db.query(LearnerSettings).filter(LearnerSettings.user_id == current_user.id).first()
    progress_map = {
        r.subtopic_id: r.status
        for r in db.query(SubtopicProgress).filter(SubtopicProgress.user_id == current_user.id).all()
    }
    remaining_items = [
        {
            "id": item["id"],
            "title": item["title"],
            "phase_number": item["phase_number"],
            "phase_title": item["phase_title"],
            "priority_tier": item.get("priority_tier", 1),
            "estimated_hours": item.get("estimated_hours", 3.0),
        }
        for item in ORDERED_SUBTOPICS
        if progress_map.get(item["id"], "Not Started") != "Completed"
    ]
    cap = compute_study_capacity(
        getattr(settings, "weekday_study_hours", None),
        getattr(settings, "weekend_study_hours", None),
    )
    grad_date = getattr(settings, "graduation_date", "2027-08-27") or "2027-08-27"
    plan = adjust_workload_by_tier(remaining_items, cap.get("estimated_monthly_study_hours"), grad_date)
    return {"capacity": cap, "plan": plan}


@app.get("/api/subtopics/{subtopic_id}")
def get_subtopic_detail(
    subtopic_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if subtopic_id not in SUBTOPIC_INDEX:
        raise HTTPException(status_code=404, detail="Subtopic not found")
    ensure_user_seeded(db, current_user.id)
    sub_data = SUBTOPIC_INDEX[subtopic_id]
    rec = (
        db.query(SubtopicProgress)
        .filter(SubtopicProgress.user_id == current_user.id, SubtopicProgress.subtopic_id == subtopic_id)
        .first()
    )
    if not rec:
        rec = SubtopicProgress(
            user_id=current_user.id,
            subtopic_id=subtopic_id,
            status="Not Started",
            saved_code=sub_data["code_examples"],
            last_visited_at=datetime.utcnow(),
        )
        db.add(rec)
    else:
        rec.last_visited_at = datetime.utcnow()
        if not rec.saved_code:
            rec.saved_code = sub_data["code_examples"]
    settings = db.query(LearnerSettings).filter(LearnerSettings.user_id == current_user.id).first()
    if settings:
        settings.last_active_subtopic_id = subtopic_id
    db.commit()
    db.refresh(rec)
    related_details = [
        {"id": rid, "title": SUBTOPIC_INDEX[rid]["title"]}
        for rid in sub_data.get("related_subtopics", [])
        if rid in SUBTOPIC_INDEX
    ]
    prerequisite_details = [
        {"id": pid, "title": SUBTOPIC_INDEX[pid]["title"]}
        for pid in sub_data.get("prerequisites", [])
        if pid in SUBTOPIC_INDEX
    ]
    return {
        **sub_data,
        "related_details": related_details,
        "prerequisite_details": prerequisite_details,
        "progress": {
            "status": rec.status,
            "bookmarked": rec.bookmarked,
            "notes": rec.notes,
            "saved_code": rec.saved_code or sub_data["code_examples"],
            "time_spent_seconds": rec.time_spent_seconds,
            "revised_count": rec.revised_count,
            "completed_at": rec.completed_at.isoformat() if rec.completed_at else None,
        },
    }


@app.patch("/api/subtopics/{subtopic_id}/progress")
def update_subtopic_progress(
    subtopic_id: str,
    payload: SubtopicProgressUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if subtopic_id not in SUBTOPIC_INDEX:
        raise HTTPException(status_code=404, detail="Subtopic not found")
    ensure_user_seeded(db, current_user.id)
    rec = (
        db.query(SubtopicProgress)
        .filter(SubtopicProgress.user_id == current_user.id, SubtopicProgress.subtopic_id == subtopic_id)
        .first()
    )
    if not rec:
        rec = SubtopicProgress(user_id=current_user.id, subtopic_id=subtopic_id)
        db.add(rec)
    if payload.status is not None:
        if payload.status not in {"Not Started", "In Progress", "Completed", "Needs Revision"}:
            raise HTTPException(status_code=400, detail="Invalid status")
        rec.status = payload.status
        rec.completed_at = (
            datetime.utcnow()
            if (payload.status == "Completed" and not rec.completed_at)
            else (None if payload.status != "Completed" else rec.completed_at)
        )
    if payload.bookmarked is not None:
        rec.bookmarked = payload.bookmarked
    if payload.notes is not None:
        rec.notes = payload.notes
    if payload.saved_code is not None:
        rec.saved_code = payload.saved_code
    if payload.add_seconds and payload.add_seconds > 0:
        rec.time_spent_seconds += payload.add_seconds
    if payload.mark_revised:
        rec.revised_count += 1
        rec.status = "Completed"
        if not rec.completed_at:
            rec.completed_at = datetime.utcnow()
    if payload.status == "Completed" or payload.mark_revised:
        today_iso = date.today().isoformat()
        existing_today = (
            db.query(StudySession)
            .filter(StudySession.user_id == current_user.id, StudySession.study_date == today_iso)
            .first()
        )
        if not existing_today:
            db.add(
                StudySession(
                    user_id=current_user.id,
                    subtopic_id=subtopic_id,
                    subtopic_title=SUBTOPIC_INDEX[subtopic_id]["title"],
                    duration_seconds=max(60, payload.add_seconds or 300),
                    study_date=today_iso,
                    notes="Completed subtopic",
                )
            )
    rec.last_visited_at = datetime.utcnow()
    settings = db.query(LearnerSettings).filter(LearnerSettings.user_id == current_user.id).first()
    if settings:
        settings.last_active_subtopic_id = subtopic_id
    db.commit()
    db.refresh(rec)
    create_automatic_backup("progress")
    return {"message": "Saved", "subtopic_id": subtopic_id, "status": rec.status, "bookmarked": rec.bookmarked}


@app.get("/api/dashboard")
def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_user_seeded(db, current_user.id)
    hierarchy = compute_hierarchy_progress(db, current_user.id)
    settings = db.query(LearnerSettings).filter(LearnerSettings.user_id == current_user.id).first()
    sessions = (
        db.query(StudySession)
        .filter(StudySession.user_id == current_user.id)
        .order_by(StudySession.study_date.desc())
        .all()
    )
    projects = db.query(ProjectRecord).filter(ProjectRecord.user_id == current_user.id).all()
    challenges = db.query(CodingPracticeRecord).filter(CodingPracticeRecord.user_id == current_user.id).all()
    total_hours = round(sum(s.duration_seconds for s in sessions) / 3600.0, 2)
    study_days = sorted({s.study_date for s in sessions if s.duration_seconds > 0}, reverse=True)
    streak = 0
    today_str = date.today().isoformat()
    yesterday_str = (date.today() - timedelta(days=1)).isoformat()
    if study_days and study_days[0] in (today_str, yesterday_str):
        curr = date.fromisoformat(study_days[0])
        day_set = set(study_days)
        while curr.isoformat() in day_set:
            streak += 1
            curr -= timedelta(days=1)
    week_ago = (date.today() - timedelta(days=6)).isoformat()
    weekly_hours = round(
        sum(s.duration_seconds for s in sessions if s.study_date >= week_ago) / 3600.0,
        2,
    )
    progress_map = {
        r.subtopic_id: r.status
        for r in db.query(SubtopicProgress).filter(SubtopicProgress.user_id == current_user.id).all()
    }
    next_sub = next(
        (item for item in ORDERED_SUBTOPICS if progress_map.get(item["id"], "Not Started") != "Completed"),
        ORDERED_SUBTOPICS[0],
    )
    skills_acquired = ["C++", "Data Structures & Algorithms", "Basic Python"] + [
        p["title"] for p in hierarchy["phases"] if p["completion_pct"] >= 50.0
    ]
    return {
        "user": {
            "id": current_user.id,
            "email": current_user.email,
            "display_name": current_user.display_name,
        },
        "overall": hierarchy["overall"],
        "tier_progress": hierarchy["tier_progress"],
        "graduation_date": getattr(settings, "graduation_date", "2027-08-27") or "2027-08-27",
        "study_capacity": compute_study_capacity(
            getattr(settings, "weekday_study_hours", None),
            getattr(settings, "weekend_study_hours", None),
        ),
        "current_position": {
            "phase_id": next_sub["phase_id"],
            "phase_number": next_sub["phase_number"],
            "phase_title": next_sub["phase_title"],
            "stage_id": next_sub["stage_id"],
            "stage_title": next_sub["stage_title"],
            "topic_id": next_sub["topic_id"],
            "topic_title": next_sub["topic_title"],
            "subtopic_id": next_sub["id"],
            "subtopic_title": next_sub["title"],
        },
        "study_metrics": {
            "total_study_hours": total_hours,
            "daily_streak": streak,
            "weekly_study_hours": weekly_hours,
            "target_daily_minutes": settings.target_daily_minutes if settings else 120,
        },
        "portfolio_metrics": {
            "completed_projects": sum(1 for p in projects if p.status == "Completed"),
            "total_projects": len(PROJECTS_DATA),
            "completed_assignments": sum(1 for c in challenges if c.completed),
            "total_assignments": len(CODING_PRACTICE_DATA),
            "github_profile_url": settings.github_profile_url if settings else "",
        },
        "skills_acquired": skills_acquired,
        "phases_overview": [
            {
                "id": p["id"],
                "number": p["number"],
                "title": p["title"],
                "completed_count": p["completed_count"],
                "total_count": p["total_count"],
                "completion_pct": p["completion_pct"],
                "status": p["status"],
            }
            for p in hierarchy["phases"]
        ],
    }


@app.get("/api/projects")
def get_projects(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_user_seeded(db, current_user.id)
    records = {
        r.project_id: r
        for r in db.query(ProjectRecord).filter(ProjectRecord.user_id == current_user.id).all()
    }
    return [
        {
            **proj,
            "record": (
                {
                    "status": records[proj["id"]].status,
                    "repo_url": records[proj["id"]].repo_url,
                    "deployment_url": records[proj["id"]].deployment_url,
                    "readme_quality": records[proj["id"]].readme_quality,
                    "code_quality": records[proj["id"]].code_quality,
                    "documentation_score": records[proj["id"]].documentation_score,
                    "notes": records[proj["id"]].notes,
                }
                if proj["id"] in records
                else {
                    "status": "Not Started",
                    "repo_url": "",
                    "deployment_url": "",
                    "readme_quality": 0,
                    "code_quality": 0,
                    "documentation_score": 0,
                    "notes": "",
                }
            ),
        }
        for proj in PROJECTS_DATA
    ]


@app.patch("/api/projects/{project_id}")
def update_project(
    project_id: str,
    payload: ProjectRecordUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_user_seeded(db, current_user.id)
    rec = (
        db.query(ProjectRecord)
        .filter(ProjectRecord.user_id == current_user.id, ProjectRecord.project_id == project_id)
        .first()
    )
    if not rec:
        raise HTTPException(status_code=404, detail="Project not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(rec, field, value)
    db.commit()
    create_automatic_backup("project")
    return {"message": "Project updated", "project_id": project_id}


@app.get("/api/coding-practice")
def get_coding_practice(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_user_seeded(db, current_user.id)
    records = {
        r.challenge_id: r
        for r in db.query(CodingPracticeRecord).filter(CodingPracticeRecord.user_id == current_user.id).all()
    }
    return [
        {
            **ch,
            "completed": records[ch["id"]].completed if ch["id"] in records else False,
            "user_code": (
                records[ch["id"]].user_code
                if (ch["id"] in records and records[ch["id"]].user_code)
                else ch["starter_code"]
            ),
        }
        for ch in CODING_PRACTICE_DATA
    ]


@app.patch("/api/coding-practice/{challenge_id}")
def update_coding_practice(
    challenge_id: str,
    payload: CodingPracticeUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_user_seeded(db, current_user.id)
    rec = (
        db.query(CodingPracticeRecord)
        .filter(
            CodingPracticeRecord.user_id == current_user.id,
            CodingPracticeRecord.challenge_id == challenge_id,
        )
        .first()
    )
    if not rec:
        raise HTTPException(status_code=404, detail="Challenge not found")
    if payload.completed is not None:
        rec.completed = payload.completed
    if payload.user_code is not None:
        rec.user_code = payload.user_code
    db.commit()
    return {"message": "Challenge updated"}


@app.get("/api/revision")
def get_revision_items(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(SubtopicProgress)
        .filter(
            SubtopicProgress.user_id == current_user.id,
            (SubtopicProgress.status == "Needs Revision") | (SubtopicProgress.bookmarked == True),
        )
        .all()
    )
    return [
        {
            "subtopic_id": r.subtopic_id,
            "title": SUBTOPIC_INDEX[r.subtopic_id]["title"],
            "phase_title": SUBTOPIC_INDEX[r.subtopic_id]["phase_title"],
            "stage_title": SUBTOPIC_INDEX[r.subtopic_id]["stage_title"],
            "topic_title": SUBTOPIC_INDEX[r.subtopic_id]["topic_title"],
            "status": r.status,
            "bookmarked": r.bookmarked,
            "notes": r.notes,
            "revised_count": r.revised_count,
            "interview_questions": SUBTOPIC_INDEX[r.subtopic_id]["interview_questions"],
            "explanation": SUBTOPIC_INDEX[r.subtopic_id]["explanation"],
        }
        for r in rows
        if r.subtopic_id in SUBTOPIC_INDEX
    ]


@app.post("/api/study-sessions")
def log_study_session(
    payload: StudySessionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_user_seeded(db, current_user.id)
    s_date = payload.study_date or date.today().isoformat()
    s_title = payload.subtopic_title or (
        SUBTOPIC_INDEX[payload.subtopic_id]["title"]
        if payload.subtopic_id in SUBTOPIC_INDEX
        else "Focused ML Study"
    )
    session_obj = StudySession(
        user_id=current_user.id,
        subtopic_id=payload.subtopic_id,
        subtopic_title=s_title,
        duration_seconds=max(1, payload.duration_seconds),
        study_date=s_date,
        notes=payload.notes or "",
    )
    db.add(session_obj)
    if payload.subtopic_id and payload.subtopic_id in SUBTOPIC_INDEX:
        rec = (
            db.query(SubtopicProgress)
            .filter(
                SubtopicProgress.user_id == current_user.id,
                SubtopicProgress.subtopic_id == payload.subtopic_id,
            )
            .first()
        )
        if not rec:
            rec = SubtopicProgress(user_id=current_user.id, subtopic_id=payload.subtopic_id, status="In Progress")
            db.add(rec)
        rec.time_spent_seconds += max(1, payload.duration_seconds)
    db.commit()
    create_automatic_backup("session")
    return {"message": "Study session logged", "id": session_obj.id}


@app.get("/api/study-analytics")
def get_study_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sessions = (
        db.query(StudySession)
        .filter(StudySession.user_id == current_user.id)
        .order_by(StudySession.created_at.desc())
        .all()
    )
    daily_map: Dict[str, int] = {}
    for s in sessions:
        daily_map[s.study_date] = daily_map.get(s.study_date, 0) + s.duration_seconds
    heatmap = []
    for offset in range(179, -1, -1):
        d_str = (date.today() - timedelta(days=offset)).isoformat()
        secs = daily_map.get(d_str, 0)
        heatmap.append({
            "date": d_str,
            "minutes": round(secs / 60.0, 1),
            "level": (
                0
                if secs == 0
                else (1 if secs < 1800 else (2 if secs < 5400 else (3 if secs < 10800 else 4)))
            ),
        })
    return {
        "heatmap": heatmap,
        "daily_totals": [{"date": k, "minutes": round(v / 60.0, 1)} for k, v in sorted(daily_map.items())[-30:]],
        "recent_sessions": [
            {
                "id": s.id,
                "subtopic_id": s.subtopic_id,
                "subtopic_title": s.subtopic_title,
                "duration_minutes": round(s.duration_seconds / 60.0, 1),
                "study_date": s.study_date,
                "notes": s.notes,
            }
            for s in sessions[:30]
        ],
    }


@app.get("/api/settings")
def get_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_user_seeded(db, current_user.id)
    s = db.query(LearnerSettings).filter(LearnerSettings.user_id == current_user.id).first()
    backups = sorted([f for f in os.listdir(BACKUP_DIR) if f.endswith(".db")], reverse=True)
    return {
        "github_profile_url": s.github_profile_url,
        "linkedin_url": s.linkedin_url,
        "target_daily_minutes": s.target_daily_minutes,
        "theme": s.theme,
        "last_active_subtopic_id": s.last_active_subtopic_id,
        "graduation_date": getattr(s, "graduation_date", "2027-08-27") or "2027-08-27",
        "weekday_study_hours": getattr(s, "weekday_study_hours", None),
        "weekend_study_hours": getattr(s, "weekend_study_hours", None),
        "backups": backups[:15],
    }


@app.patch("/api/settings")
def update_settings(
    payload: SettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_user_seeded(db, current_user.id)
    s = db.query(LearnerSettings).filter(LearnerSettings.user_id == current_user.id).first()
    for field, value in payload.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(s, field, value)
    db.commit()
    return {"message": "Settings saved"}


@app.get("/api/export")
def export_all_records(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_user_seeded(db, current_user.id)
    settings = db.query(LearnerSettings).filter(LearnerSettings.user_id == current_user.id).first()
    return {
        "exported_at": datetime.utcnow().isoformat(),
        "app": "MY ML JOURNEY",
        "user": {"email": current_user.email, "display_name": current_user.display_name},
        "settings": {
            "github_profile_url": settings.github_profile_url,
            "linkedin_url": settings.linkedin_url,
            "target_daily_minutes": settings.target_daily_minutes,
            "theme": settings.theme,
            "last_active_subtopic_id": settings.last_active_subtopic_id,
            "graduation_date": getattr(settings, "graduation_date", "2027-08-27"),
            "weekday_study_hours": getattr(settings, "weekday_study_hours", None),
            "weekend_study_hours": getattr(settings, "weekend_study_hours", None),
        },
        "subtopic_progress": [
            {
                "subtopic_id": r.subtopic_id,
                "status": r.status,
                "bookmarked": r.bookmarked,
                "notes": r.notes,
                "saved_code": r.saved_code,
                "time_spent_seconds": r.time_spent_seconds,
                "revised_count": r.revised_count,
                "completed_at": r.completed_at.isoformat() if r.completed_at else None,
            }
            for r in db.query(SubtopicProgress).filter(SubtopicProgress.user_id == current_user.id).all()
        ],
        "study_sessions": [
            {
                "subtopic_id": s.subtopic_id,
                "subtopic_title": s.subtopic_title,
                "duration_seconds": s.duration_seconds,
                "study_date": s.study_date,
                "notes": s.notes,
            }
            for s in db.query(StudySession).filter(StudySession.user_id == current_user.id).all()
        ],
        "project_records": [
            {
                "project_id": p.project_id,
                "status": p.status,
                "repo_url": p.repo_url,
                "deployment_url": p.deployment_url,
                "readme_quality": p.readme_quality,
                "code_quality": p.code_quality,
                "documentation_score": p.documentation_score,
                "notes": p.notes,
            }
            for p in db.query(ProjectRecord).filter(ProjectRecord.user_id == current_user.id).all()
        ],
        "coding_practice": [
            {
                "challenge_id": c.challenge_id,
                "completed": c.completed,
                "user_code": c.user_code,
            }
            for c in db.query(CodingPracticeRecord).filter(CodingPracticeRecord.user_id == current_user.id).all()
        ],
    }


@app.post("/api/restore")
def restore_records(
    payload: RestorePayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_user_seeded(db, current_user.id)
    create_automatic_backup("pre_restore")
    data = payload.data
    if "settings" in data:
        s = db.query(LearnerSettings).filter(LearnerSettings.user_id == current_user.id).first()
        if s:
            for k, v in data["settings"].items():
                if k != "user_id" and hasattr(s, k) and v is not None:
                    setattr(s, k, v)
    for item in data.get("subtopic_progress", []):
        sid = item.get("subtopic_id")
        if sid in SUBTOPIC_INDEX:
            rec = (
                db.query(SubtopicProgress)
                .filter(SubtopicProgress.user_id == current_user.id, SubtopicProgress.subtopic_id == sid)
                .first()
                or SubtopicProgress(user_id=current_user.id, subtopic_id=sid)
            )
            db.add(rec)
            rec.status = item.get("status", "Not Started")
            rec.bookmarked = bool(item.get("bookmarked", False))
            rec.notes = item.get("notes", "")
            rec.saved_code = item.get("saved_code", "")
            rec.time_spent_seconds = int(item.get("time_spent_seconds", 0))
            rec.revised_count = int(item.get("revised_count", 0))
    for item in data.get("project_records", []):
        rec = (
            db.query(ProjectRecord)
            .filter(
                ProjectRecord.user_id == current_user.id,
                ProjectRecord.project_id == item.get("project_id"),
            )
            .first()
        )
        if rec:
            rec.status = item.get("status", rec.status)
            rec.repo_url = item.get("repo_url", rec.repo_url)
            rec.deployment_url = item.get("deployment_url", rec.deployment_url)
            rec.readme_quality = int(item.get("readme_quality", rec.readme_quality))
            rec.code_quality = int(item.get("code_quality", rec.code_quality))
            rec.documentation_score = int(item.get("documentation_score", rec.documentation_score))
            rec.notes = item.get("notes", rec.notes)
    for item in data.get("coding_practice", []):
        rec = (
            db.query(CodingPracticeRecord)
            .filter(
                CodingPracticeRecord.user_id == current_user.id,
                CodingPracticeRecord.challenge_id == item.get("challenge_id"),
            )
            .first()
        )
        if rec:
            rec.completed = bool(item.get("completed", rec.completed))
            rec.user_code = item.get("user_code", rec.user_code)
    db.commit()
    return {"message": "Learning history restored successfully"}


@app.post("/api/backup/now")
def trigger_manual_backup(_user: User = Depends(get_current_user)):
    return {"message": "Backup created", "filename": create_automatic_backup("manual")}

@app.get("/api/schedule/capacity-plan")
def get_capacity_plan(
    graduation_month: str | None = None,
    weekday_study_hours: float | None = None,
    weekend_study_hours: float | None = None,
    current_user=Depends(get_current_user),
):
    from app.tier_planner import compute_study_capacity, adjust_workload_by_tier

    wd = weekday_study_hours if weekday_study_hours is not None else getattr(current_user, "weekday_study_hours", 2.0)
    we = weekend_study_hours if weekend_study_hours is not None else getattr(current_user, "weekend_study_hours", 4.0)
    grad_date = getattr(current_user, "graduation_date", "2027-08-27") or "2027-08-27"

    cap = compute_study_capacity(
        weekday_study_hours=wd,
        weekend_study_hours=we,
        graduation_date=grad_date,
        graduation_month=graduation_month,
    )

    all_subs = [
        sub
        for p in ROADMAP_DATA["phases"]
        for s in p["stages"]
        for t in s["topics"]
        for sub in t["subtopics"]
    ]
    plan = adjust_workload_by_tier(
        items=all_subs,
        monthly_capacity_hours=cap["estimated_monthly_study_hours"],
        graduation_date=cap["graduation_date"],
        graduation_month=cap["graduation_month"],
        months_until_graduation=cap["months_until_graduation"],
    )
    return {
        "capacity": cap,
        "summary": {
            "total_subtopics": len(all_subs),
            "preserved_tier1_count": len(plan["preserved_tier1_items"]),
            "scheduled_tier2_count": len(plan["scheduled_tier2_items"]),
            "deferred_tier2_count": len(plan["deferred_tier2_items"]),
            "post_graduation_tier3_count": len(plan["post_graduation_tier3_items"]),
            "schedule_overloaded": plan["schedule_overloaded"],
            "allocated_pre_graduation_hours": plan["allocated_pre_graduation_hours"],
            "total_available_hours_until_graduation": cap["total_available_hours_until_graduation"],
            "tier_hours_summary": plan["tier_hours_summary"],
        },
        "deferred_tier2_titles": [i["title"] for i in plan["deferred_tier2_items"]],
        "post_graduation_tier3_titles": [i["title"] for i in plan["post_graduation_tier3_items"]],
    }
