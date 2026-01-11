from dataclasses import dataclass
from typing import List, Optional, Dict, Any


@dataclass
class ReferenceData:
    ground_truth: str
    metadata: Dict[str, Any]


@dataclass
class ModelOutput:
    text: str
    confidence: Optional[float] = None
    metadata: Optional[Dict[str, Any]] = None


@dataclass
class ExtractedClaim:
    text: str
    normalized: str
    position: int


@dataclass
class VerificationResult:
    claim: ExtractedClaim
    outcome: str
    match_score: float
    reference_evidence: Optional[str] = None


@dataclass
class OutputEvaluation:
    output_id: str
    correctness_score: float
    claims: List[ExtractedClaim]
    verifications: List[VerificationResult]
    confidence: Optional[float]
    failure_category: Optional[str]
    error: Optional[str] = None


@dataclass
class CalibrationMetrics:
    predicted_confidences: List[float]
    observed_correctness: List[float]
    calibration_error: float
    bins: List[Dict[str, Any]]


@dataclass
class EvaluationResult:
    run_id: str
    output_evaluations: List[OutputEvaluation]
    aggregate_metrics: Dict[str, float]
    calibration: Optional[CalibrationMetrics]
    failure_summary: Dict[str, int]


@dataclass
class EvaluationInput:
    run_id: str
    model_outputs: List[ModelOutput]
    reference_data: List[ReferenceData]
    config: Dict[str, Any]
