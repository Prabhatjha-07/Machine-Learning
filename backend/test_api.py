import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from app.main import app, get_current_user
from app.tier_planner import classify_priority_tier

client = TestClient(app)


class DummyUser:
    id = 1
    email = "test@example.com"
    full_name = "Test User"
    graduation_date = "2027-08-27"
    weekday_study_hours = 2.0
    weekend_study_hours = 4.0


def test_health_roadmap_and_tier_corrections():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["total_subtopics"] == 351

    # Verify all 6 tier rules
    assert classify_priority_tier("Supervised Learning Fundamentals") == 1
    assert classify_priority_tier("Unsupervised Learning Fundamentals") == 1
    assert classify_priority_tier("K-Means and DBSCAN Clustering") == 2
    assert classify_priority_tier("MLflow Experiment Tracking Basics") == 1
    assert classify_priority_tier("Model Registry Promotion and DVC Versioning") == 2
    assert classify_priority_tier("Basic RAG Evaluation and Recall@K") == 1
    assert classify_priority_tier("Building a Small Transformer from Scratch") == 2
    assert classify_priority_tier("Model Serving Fundamentals with vLLM") == 3
    assert classify_priority_tier("Advanced Model Quantization (GPTQ / AWQ)") == 3

    app.dependency_overrides[get_current_user] = lambda: DummyUser()
    try:
        rm_res = client.get("/api/roadmap")
        assert rm_res.status_code == 200
        assert len(rm_res.json()["phases"]) == 20

        proj_res = client.get("/api/projects")
        assert proj_res.status_code == 200
        assert len(proj_res.json()) == 17

        # Test tight schedule overload: preserves Tier 1 first, defers Tier 2 overflow, moves Tier 3 post-grad
        tight_res = client.get(
            "/api/schedule/capacity-plan",
            params={"graduation_month": "2027-08", "weekday_study_hours": 1.0, "weekend_study_hours": 2.0},
        )
        assert tight_res.status_code == 200
        data = tight_res.json()
        assert data["capacity"]["weekly_study_hours"] == 9.0
        assert data["summary"]["schedule_overloaded"] is True
        assert data["summary"]["deferred_tier2_count"] > 0
        assert data["summary"]["post_graduation_tier3_count"] > 0
    finally:
        app.dependency_overrides.clear()
