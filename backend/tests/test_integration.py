import pytest
from fastapi.testclient import TestClient
from backend.api import app
from backend.orchestration import EvaluationOrchestrator
from backend.persistence import PersistenceLayer
from backend.config import Config
import tempfile


@pytest.fixture
def test_client():
    return TestClient(app)


@pytest.fixture
def sample_evaluation_request():
    return {
        "reference_data": [
            {"ground_truth": "The sky is blue"},
            {"ground_truth": "The grass is green"}
        ],
        "model_outputs": [
            {"text": "The sky is blue. The grass is green.", "confidence": 0.9}
        ],
        "config": {}
    }


def test_create_and_retrieve_evaluation(test_client, sample_evaluation_request):
    response = test_client.post("/evaluations", json=sample_evaluation_request)
    
    assert response.status_code == 201
    data = response.json()
    assert "run_id" in data
    assert data["status"] == "completed"
    assert "result" in data
    
    run_id = data["run_id"]
    
    get_response = test_client.get(f"/evaluations/{run_id}")
    assert get_response.status_code == 200
    assert get_response.json()["run_id"] == run_id


def test_list_evaluations(test_client, sample_evaluation_request):
    test_client.post("/evaluations", json=sample_evaluation_request)
    
    response = test_client.get("/evaluations")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_get_evaluation_status(test_client, sample_evaluation_request):
    create_response = test_client.post("/evaluations", json=sample_evaluation_request)
    run_id = create_response.json()["run_id"]
    
    status_response = test_client.get(f"/evaluations/{run_id}/status")
    assert status_response.status_code == 200
    assert status_response.json()["status"] == "completed"


def test_invalid_request_missing_reference(test_client):
    response = test_client.post("/evaluations", json={
        "reference_data": [],
        "model_outputs": [{"text": "test"}],
        "config": {}
    })
    
    assert response.status_code == 400


def test_invalid_request_missing_outputs(test_client):
    response = test_client.post("/evaluations", json={
        "reference_data": [{"ground_truth": "test"}],
        "model_outputs": [],
        "config": {}
    })
    
    assert response.status_code == 400
