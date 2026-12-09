from typing import Optional, Dict, Any
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    display_name: Optional[str] = Field(default=None, max_length=120)


class LoginRequest(BaseModel):
    email: str
    password: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]


class SubtopicProgressUpdate(BaseModel):
    status: Optional[str] = None
    bookmarked: Optional[bool] = None
    notes: Optional[str] = None
    saved_code: Optional[str] = None
    add_seconds: Optional[int] = None
    mark_revised: Optional[bool] = None


class PythonExecuteRequest(BaseModel):
    code: str
    stdin_input: Optional[str] = ""


class StudySessionCreate(BaseModel):
    subtopic_id: Optional[str] = None
    subtopic_title: Optional[str] = None
    duration_seconds: int
    study_date: Optional[str] = None
    notes: Optional[str] = ""


class ProjectRecordUpdate(BaseModel):
    status: Optional[str] = None
    repo_url: Optional[str] = None
    deployment_url: Optional[str] = None
    readme_quality: Optional[int] = None
    code_quality: Optional[int] = None
    documentation_score: Optional[int] = None
    notes: Optional[str] = None


class CodingPracticeUpdate(BaseModel):
    completed: Optional[bool] = None
    user_code: Optional[str] = None


class SettingsUpdate(BaseModel):
    github_profile_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    target_daily_minutes: Optional[int] = None
    theme: Optional[str] = None
    last_active_subtopic_id: Optional[str] = None
    graduation_date: Optional[str] = None
    weekday_study_hours: Optional[float] = None
    weekend_study_hours: Optional[float] = None


class RestorePayload(BaseModel):
    data: Dict[str, Any]