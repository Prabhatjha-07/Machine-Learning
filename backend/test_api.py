import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from app.main import app, get_current_user

client = TestClient(app)


class DummyUser:
    id = 1
    email = "test@example.com"
    full_name = "Test User"
    graduation_date = "2027-08-27"
    weekday_study_hours = 2.0
    weekend_study_hours = 4.0


def test_health_and_roadmap():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["total_subtopics"] == 337

    app.dependency_overrides[get_current_user] = lambda: DummyUser()
    try:
        rm_res = client.get("/api/roadmap")
        assert rm_res.status_code == 200
        rm = rm_res.json()
        assert len(rm["phases"]) == 20

        proj_res = client.get("/api/projects")
        assert proj_res.status_code == 200
        assert len(proj_res.json()) == 17
    finally:
        app.dependency_overrides.clear()
