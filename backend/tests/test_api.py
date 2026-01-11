import tempfile
from fastapi.testclient import TestClient
from backend.api import app
from backend.config import Config
from backend.orchestration import EvaluationOrchestrator
from backend.persistence import PersistenceLayer


def create_test_client():
    return TestClient(app)


def test_create_evaluation():
    client = create_test_client()
    
    response = client.post("/evaluations", json={
        "reference_data": [{"ground_truth": "The sky is blue"}],
        "model_outputs": [{"text": "The sky is blue.", "confidence": 0.9}],
        "config": {}
    })
    
    assert response.status_code == 200
    data = response.json()
    assert "run_id" in data
    assert data["status"] == "completed"
    assert "result" in data


def test_create_evaluation_invalid_request():
    client = create_test_client()
    
    response = client.post("/evaluations", json={
        "reference_data": [],
        "model_outputs": [{"text": "test"}]
    })
    
    assert response.status_code == 400


def test_get_evaluation():
    client = create_test_client()
    
    create_response = client.post("/evaluations", json={
        "reference_data": [{"ground_truth": "test"}],
        "model_outputs": [{"text": "test output"}],
        "config": {}
    })
    
    run_id = create_response.json()["run_id"]
    
    response = client.get(f"/evaluations/{run_id}")
    
    assert response.status_code == 200
    data = response.json()
    assert data["run_id"] == run_id
    assert data["status"] == "completed"


def test_get_nonexistent_evaluation():
    client = create_test_client()
    
    response = client.get("/evaluations/nonexistent")
    
    assert response.status_code == 404


def test_get_evaluation_status():
    client = create_test_client()
    
    create_response = client.post("/evaluations", json={
        "reference_data": [{"ground_truth": "test"}],
        "model_outputs": [{"text": "test output"}],
        "config": {}
    })
    
    run_id = create_response.json()["run_id"]
    
    response = client.get(f"/evaluations/{run_id}/status")
    
    assert response.status_code == 200
    data = response.json()
    assert data["run_id"] == run_id
    assert "status" in data


def test_list_evaluations():
    client = create_test_client()
    
    client.post("/evaluations", json={
        "reference_data": [{"ground_truth": "test"}],
        "model_outputs": [{"text": "test output"}],
        "config": {}
    })
    
    response = client.get("/evaluations")
    
    assert response.status_code == 200
    runs = response.json()
    assert isinstance(runs, list)
