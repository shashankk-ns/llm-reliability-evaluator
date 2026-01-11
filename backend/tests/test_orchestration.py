import tempfile
import shutil
from backend.orchestration import EvaluationOrchestrator
from backend.persistence import PersistenceLayer
from backend.config import Config


def test_create_run():
    with tempfile.TemporaryDirectory() as tmpdir:
        config = Config(
            results_directory=f"{tmpdir}/results",
            inputs_directory=f"{tmpdir}/inputs"
        )
        persistence = PersistenceLayer(config=config)
        orchestrator = EvaluationOrchestrator(persistence=persistence, config=config)
        
        request_data = {
            "reference_data": [{"ground_truth": "test"}],
            "model_outputs": [{"text": "test output"}],
            "config": {}
        }
        
        run_id = orchestrator.create_run(request_data)
        
        assert run_id is not None
        status = orchestrator.get_status(run_id)
        assert status.status == "pending"
        assert status.run_id == run_id


def test_execute_run():
    with tempfile.TemporaryDirectory() as tmpdir:
        config = Config(
            results_directory=f"{tmpdir}/results",
            inputs_directory=f"{tmpdir}/inputs"
        )
        persistence = PersistenceLayer(config=config)
        orchestrator = EvaluationOrchestrator(persistence=persistence, config=config)
        
        request_data = {
            "reference_data": [{"ground_truth": "The sky is blue"}],
            "model_outputs": [{"text": "The sky is blue.", "confidence": 0.9}],
            "config": {}
        }
        
        run_id = orchestrator.create_run(request_data)
        status = orchestrator.execute_run(run_id)
        
        assert status.status == "completed"
        assert status.total_outputs == 1
        assert status.evaluated_outputs == 1
        
        result = orchestrator.get_result(run_id)
        assert result is not None
        assert result["run_id"] == run_id
        assert "aggregate_metrics" in result


def test_execute_run_with_error():
    with tempfile.TemporaryDirectory() as tmpdir:
        config = Config(
            results_directory=f"{tmpdir}/results",
            inputs_directory=f"{tmpdir}/inputs"
        )
        persistence = PersistenceLayer(config=config)
        orchestrator = EvaluationOrchestrator(persistence=persistence, config=config)
        
        request_data = {
            "reference_data": [],
            "model_outputs": [{"text": "test"}],
            "config": {}
        }
        
        run_id = orchestrator.create_run(request_data)
        status = orchestrator.execute_run(run_id)
        
        assert status.status in ["completed", "failed"]


def test_get_nonexistent_run():
    with tempfile.TemporaryDirectory() as tmpdir:
        config = Config(
            results_directory=f"{tmpdir}/results",
            inputs_directory=f"{tmpdir}/inputs"
        )
        persistence = PersistenceLayer(config=config)
        orchestrator = EvaluationOrchestrator(persistence=persistence, config=config)
        
        status = orchestrator.get_status("nonexistent")
        assert status is None
        
        result = orchestrator.get_result("nonexistent")
        assert result is None
