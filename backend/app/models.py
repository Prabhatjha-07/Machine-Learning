from datetime import datetime, date
from sqlalchemy import (
    Float,
    Column,
    Integer,
    String,
    Boolean,
    Text,
    DateTime,
    ForeignKey,
    UniqueConstraint,
)
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    display_name = Column(String(120), nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class SubtopicProgress(Base):
    __tablename__ = "subtopic_progress"
    __table_args__ = (UniqueConstraint("user_id", "subtopic_id", name="uq_user_subtopic"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    subtopic_id = Column(String(120), index=True, nullable=False)
    status = Column(String(40), default="Not Started")
    bookmarked = Column(Boolean, default=False)
    notes = Column(Text, default="")
    saved_code = Column(Text, default="")
    time_spent_seconds = Column(Integer, default=0)
    revised_count = Column(Integer, default=0)
    completed_at = Column(DateTime, nullable=True)
    last_visited_at = Column(DateTime, default=datetime.utcnow)


class StudySession(Base):
    __tablename__ = "study_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    subtopic_id = Column(String(120), nullable=True)
    subtopic_title = Column(String(255), default="Focused ML Study")
    duration_seconds = Column(Integer, default=0)
    study_date = Column(String(20), default=lambda: date.today().isoformat(), index=True)
    notes = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)


class ProjectRecord(Base):
    __tablename__ = "project_records"
    __table_args__ = (UniqueConstraint("user_id", "project_id", name="uq_user_project"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    project_id = Column(String(120), index=True, nullable=False)
    status = Column(String(40), default="Not Started")
    repo_url = Column(String(300), default="")
    deployment_url = Column(String(300), default="")
    readme_quality = Column(Integer, default=0)
    code_quality = Column(Integer, default=0)
    documentation_score = Column(Integer, default=0)
    notes = Column(Text, default="")


class CodingPracticeRecord(Base):
    __tablename__ = "coding_practice_records"
    __table_args__ = (UniqueConstraint("user_id", "challenge_id", name="uq_user_challenge"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    challenge_id = Column(String(120), index=True, nullable=False)
    completed = Column(Boolean, default=False)
    user_code = Column(Text, default="")


class LearnerSettings(Base):
    __tablename__ = "learner_settings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, index=True, nullable=False)
    github_profile_url = Column(String(300), default="")
    linkedin_url = Column(String(300), default="")
    target_daily_minutes = Column(Integer, default=120)
    theme = Column(String(20), default="dark")
    last_active_subtopic_id = Column(String(120), default="p01-s01-t01-sub01")
    graduation_date = Column(String(32), nullable=True, default="2027-08-27")
    weekday_study_hours = Column(Float, nullable=True)
    weekend_study_hours = Column(Float, nullable=True)