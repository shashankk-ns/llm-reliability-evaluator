from typing import Dict
from .schemas import (
    EvaluationInput,
    EvaluationResult,
    ModelOutput,
    ReferenceData,
    OutputEvaluation
)
from .claim_extraction import extract_claims
from .verification import verify_claim
from .calibration import compute_calibration_metrics
from .failure_categorization import categorize_failure


def evaluate(input_data: EvaluationInput) -> EvaluationResult:
    output_evaluations = []
    
    for idx, model_output in enumerate(input_data.model_outputs):
        try:
            evaluation = _evaluate_single_output(
                output_id=f"output_{idx}",
                model_output=model_output,
                reference_data=input_data.reference_data,
                config=input_data.config
            )
            output_evaluations.append(evaluation)
        except Exception as e:
            error_evaluation = OutputEvaluation(
                output_id=f"output_{idx}",
                correctness_score=0.0,
                claims=[],
                verifications=[],
                confidence=model_output.confidence,
                failure_category="evaluation_error",
                error=str(e)
            )
            output_evaluations.append(error_evaluation)
    
    aggregate_metrics = _compute_aggregate_metrics(output_evaluations)
    calibration = compute_calibration_metrics(output_evaluations)
    failure_summary = _compute_failure_summary(output_evaluations)
    
    return EvaluationResult(
        run_id=input_data.run_id,
        output_evaluations=output_evaluations,
        aggregate_metrics=aggregate_metrics,
        calibration=calibration,
        failure_summary=failure_summary
    )


def _evaluate_single_output(
    output_id: str,
    model_output: ModelOutput,
    reference_data: list[ReferenceData],
    config: Dict
) -> OutputEvaluation:
    claims = extract_claims(model_output.text)
    
    verifications = []
    for claim in claims:
        verification = verify_claim(claim, reference_data)
        verifications.append(verification)
    
    correctness_score = _compute_correctness_score(verifications)
    
    failure_category = categorize_failure(OutputEvaluation(
        output_id=output_id,
        correctness_score=correctness_score,
        claims=claims,
        verifications=verifications,
        confidence=model_output.confidence,
        failure_category=None
    ))
    
    return OutputEvaluation(
        output_id=output_id,
        correctness_score=correctness_score,
        claims=claims,
        verifications=verifications,
        confidence=model_output.confidence,
        failure_category=failure_category
    )


def _compute_correctness_score(verifications: list) -> float:
    if not verifications:
        return 0.0
    
    verified_count = sum(1 for v in verifications if v.outcome == "verified")
    uncertain_count = sum(1 for v in verifications if v.outcome == "uncertain")
    total = len(verifications)
    
    if total == 0:
        return 0.0
    
    verified_weight = verified_count / total
    uncertain_weight = (uncertain_count / total) * 0.5
    
    return verified_weight + uncertain_weight


def _compute_aggregate_metrics(evaluations: list[OutputEvaluation]) -> Dict[str, float]:
    if not evaluations:
        return {
            "total_outputs": 0,
            "avg_correctness": 0.0,
            "success_rate": 0.0
        }
    
    total = len(evaluations)
    successful = sum(1 for e in evaluations if e.correctness_score >= 0.8)
    avg_correctness = sum(e.correctness_score for e in evaluations) / total
    
    return {
        "total_outputs": float(total),
        "avg_correctness": avg_correctness,
        "success_rate": successful / total if total > 0 else 0.0
    }


def _compute_failure_summary(evaluations: list[OutputEvaluation]) -> Dict[str, int]:
    summary = {}
    
    for evaluation in evaluations:
        category = evaluation.failure_category
        if category:
            summary[category] = summary.get(category, 0) + 1
    
    return summary
