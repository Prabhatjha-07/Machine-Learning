import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_and_roadmap():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["total_subtopics"] == 337
    rm = client.get("/api/roadmap").json()
    assert len(rm["phases"]) == 16
