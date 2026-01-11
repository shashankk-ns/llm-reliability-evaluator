import tempfile
import os
from backend.persistence import PersistenceLayer
from backend.config import Config


def test_save_and_load_input():
    with tempfile.TemporaryDirectory() as tmpdir:
        config = Config(
            results_directory=f"{tmpdir}/results",
            inputs_directory=f"{tmpdir}/inputs"
        )
        persistence = PersistenceLayer(config=config)
        
        input_data = {
            "reference_data": [{"ground_truth": "test"}],
            "model_outputs": [{"text": "output"}]
        }
        
        persistence.save_input("test_run", input_data)
        loaded = persistence.load_input("test_run")
        
        assert loaded == input_data


def test_save_and_load_result():
    with tempfile.TemporaryDirectory() as tmpdir:
        config = Config(
            results_directory=f"{tmpdir}/results",
            inputs_directory=f"{tmpdir}/inputs"
        )
        persistence = PersistenceLayer(config=config)
        
        result_data = {
            "run_id": "test_run",
            "aggregate_metrics": {"total_outputs": 1}
        }
        
        persistence.save_result("test_run", result_data)
        loaded = persistence.load_result("test_run")
        
        assert loaded == result_data


def test_load_nonexistent():
    with tempfile.TemporaryDirectory() as tmpdir:
        config = Config(
            results_directory=f"{tmpdir}/results",
            inputs_directory=f"{tmpdir}/inputs"
        )
        persistence = PersistenceLayer(config=config)
        
        assert persistence.load_input("nonexistent") is None
        assert persistence.load_result("nonexistent") is None


def test_list_runs():
    with tempfile.TemporaryDirectory() as tmpdir:
        config = Config(
            results_directory=f"{tmpdir}/results",
            inputs_directory=f"{tmpdir}/inputs"
        )
        persistence = PersistenceLayer(config=config)
        
        status1 = {"run_id": "run1", "status": "completed"}
        status2 = {"run_id": "run2", "status": "pending"}
        
        persistence.save_status("run1", status1)
        persistence.save_status("run2", status2)
        
        runs = persistence.list_runs()
        
        assert "run1" in runs
        assert "run2" in runs
