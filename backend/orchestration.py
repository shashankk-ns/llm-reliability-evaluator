import uuid
from datetime import datetime
from typing import Dict, Any, Optional
import hashlib
import json
from evaluator import evaluate, EvaluationInput, ModelOutput, ReferenceData
from .persistence import PersistenceLayer
from .config import get_config
from .schemas import RunStatus
from .caching import get_cached_evaluation, cache_evaluation


class EvaluationOrchestrator:
    def __init__(self, persistence: Optional[PersistenceLayer] = None, config=None):
        self.persistence = persistence or PersistenceLayer()
        self.config = config or get_config()
        self._active_runs: Dict[str, RunStatus] = {}
    
    def create_run(self, request_data: Dict[str, Any]) -> str:
        run_id = str(uuid.uuid4())
        
        status = RunStatus(
            run_id=run_id,
            status="pending",
            created_at=datetime.utcnow().isoformat()
        )
        
        self._active_runs[run_id] = status
        self.persistence.save_status(run_id, self._status_to_dict(status))
        self.persistence.save_input(run_id, request_data)
        
        return run_id
    
    def execute_run(self, run_id: str) -> RunStatus:
        status = self._get_status(run_id)
        if not status:
            raise ValueError(f"Run {run_id} not found")
        
        if status.status == "completed":
            return status
        
        try:
            status.status = "running"
            self._update_status(status)
            
            input_data = self.persistence.load_input(run_id)
            if not input_data:
                raise ValueError(f"Input data for run {run_id} not found")
            
            cache_key = self._generate_cache_key(input_data)
            cached_result = get_cached_evaluation(cache_key)
            
            if cached_result:
                self.persistence.save_result(run_id, cached_result)
                status.status = "completed"
                status.completed_at = datetime.utcnow().isoformat()
                status.total_outputs = cached_result.get("aggregate_metrics", {}).get("total_outputs", 0)
                status.evaluated_outputs = status.total_outputs
            else:
                evaluation_input = self._build_evaluation_input(run_id, input_data)
                result = evaluate(evaluation_input)
                
                result_dict = self._result_to_dict(result)
                cache_evaluation(cache_key, result_dict)
                self.persistence.save_result(run_id, result_dict)
                
                status.status = "completed"
                status.completed_at = datetime.utcnow().isoformat()
                status.total_outputs = len(result.output_evaluations)
                status.evaluated_outputs = len([e for e in result.output_evaluations if e.error is None])
            
        except Exception as e:
            status.status = "failed"
            status.error = str(e)
            status.completed_at = datetime.utcnow().isoformat()
        
        self._update_status(status)
        return status
    
    def _generate_cache_key(self, input_data: Dict[str, Any]) -> str:
        cache_data = {
            "reference_data": input_data.get("reference_data", []),
            "model_outputs": [
                {"text": output.get("text", ""), "confidence": output.get("confidence")}
                for output in input_data.get("model_outputs", [])
            ]
        }
        serialized = json.dumps(cache_data, sort_keys=True)
        return hashlib.md5(serialized.encode()).hexdigest()
    
    def get_status(self, run_id: str) -> Optional[RunStatus]:
        return self._get_status(run_id)
    
    def get_result(self, run_id: str) -> Optional[Dict[str, Any]]:
        status = self._get_status(run_id)
        if not status or status.status != "completed":
            return None
        return self.persistence.load_result(run_id)
    
    def _get_status(self, run_id: str) -> Optional[RunStatus]:
        if run_id in self._active_runs:
            return self._active_runs[run_id]
        
        status_dict = self.persistence.load_status(run_id)
        if status_dict:
            return self._dict_to_status(status_dict)
        
        return None
    
    def _update_status(self, status: RunStatus) -> None:
        self._active_runs[status.run_id] = status
        self.persistence.save_status(status.run_id, self._status_to_dict(status))
    
    def _build_evaluation_input(self, run_id: str, input_data: Dict[str, Any]) -> EvaluationInput:
        reference_data = [
            ReferenceData(
                ground_truth=ref.get("ground_truth", ""),
                metadata=ref.get("metadata", {})
            )
            for ref in input_data.get("reference_data", [])
        ]
        
        model_outputs = [
            ModelOutput(
                text=output.get("text", ""),
                confidence=output.get("confidence"),
                metadata=output.get("metadata")
            )
            for output in input_data.get("model_outputs", [])
        ]
        
        if len(model_outputs) > self.config.max_outputs_per_run:
            raise ValueError(f"Exceeds maximum outputs per run: {self.config.max_outputs_per_run}")
        
        config = input_data.get("config", {})
        if "evaluation_threshold" not in config:
            config["evaluation_threshold"] = self.config.evaluation_threshold
        
        return EvaluationInput(
            run_id=run_id,
            model_outputs=model_outputs,
            reference_data=reference_data,
            config=config
        )
    
    def _result_to_dict(self, result) -> Dict[str, Any]:
        return {
            "run_id": result.run_id,
            "output_evaluations": [
                {
                    "output_id": e.output_id,
                    "correctness_score": e.correctness_score,
                    "confidence": e.confidence,
                    "failure_category": e.failure_category,
                    "error": e.error,
                    "claims_count": len(e.claims),
                    "verified_count": sum(1 for v in e.verifications if v.outcome == "verified")
                }
                for e in result.output_evaluations
            ],
            "aggregate_metrics": result.aggregate_metrics,
            "calibration": self._calibration_to_dict(result.calibration) if result.calibration else None,
            "failure_summary": result.failure_summary
        }
    
    def _calibration_to_dict(self, calibration) -> Dict[str, Any]:
        return {
            "calibration_error": calibration.calibration_error,
            "bins": calibration.bins
        }
    
    def _status_to_dict(self, status: RunStatus) -> Dict[str, Any]:
        return {
            "run_id": status.run_id,
            "status": status.status,
            "created_at": status.created_at,
            "completed_at": status.completed_at,
            "error": status.error,
            "total_outputs": status.total_outputs,
            "evaluated_outputs": status.evaluated_outputs
        }
    
    def _dict_to_status(self, status_dict: Dict[str, Any]) -> RunStatus:
        return RunStatus(
            run_id=status_dict["run_id"],
            status=status_dict["status"],
            created_at=status_dict["created_at"],
            completed_at=status_dict.get("completed_at"),
            error=status_dict.get("error"),
            total_outputs=status_dict.get("total_outputs"),
            evaluated_outputs=status_dict.get("evaluated_outputs")
        )
