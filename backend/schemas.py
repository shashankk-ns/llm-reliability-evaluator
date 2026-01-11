from dataclasses import dataclass
from typing import List, Optional, Dict, Any


@dataclass
class EvaluationRequest:
    reference_data: List[Dict[str, Any]]
    model_outputs: List[Dict[str, Any]]
    config: Optional[Dict[str, Any]] = None


@dataclass
class RunStatus:
    run_id: str
    status: str
    created_at: str
    completed_at: Optional[str] = None
    error: Optional[str] = None
    total_outputs: Optional[int] = None
    evaluated_outputs: Optional[int] = None


@dataclass
class EvaluationResponse:
    run_id: str
    status: str
    result: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
