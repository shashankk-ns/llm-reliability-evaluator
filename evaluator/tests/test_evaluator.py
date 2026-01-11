from evaluator.evaluator import evaluate, _compute_correctness_score
from evaluator.schemas import EvaluationInput, ModelOutput, ReferenceData


def test_evaluate_single_output():
    input_data = EvaluationInput(
        run_id="test_run",
        model_outputs=[
            ModelOutput(text="The sky is blue. The grass is green.", confidence=0.9)
        ],
        reference_data=[
            ReferenceData(ground_truth="The sky is blue", metadata={}),
            ReferenceData(ground_truth="The grass is green", metadata={})
        ],
        config={}
    )
    
    result = evaluate(input_data)
    
    assert result.run_id == "test_run"
    assert len(result.output_evaluations) == 1
    assert result.output_evaluations[0].correctness_score > 0.0
    assert len(result.output_evaluations[0].claims) > 0
    assert len(result.output_evaluations[0].verifications) > 0


def test_evaluate_multiple_outputs():
    input_data = EvaluationInput(
        run_id="test_run",
        model_outputs=[
            ModelOutput(text="The sky is blue.", confidence=0.9),
            ModelOutput(text="The grass is green.", confidence=0.8)
        ],
        reference_data=[
            ReferenceData(ground_truth="The sky is blue", metadata={}),
            ReferenceData(ground_truth="The grass is green", metadata={})
        ],
        config={}
    )
    
    result = evaluate(input_data)
    
    assert len(result.output_evaluations) == 2
    assert result.aggregate_metrics["total_outputs"] == 2.0
    assert "avg_correctness" in result.aggregate_metrics


def test_evaluate_with_error_handling():
    input_data = EvaluationInput(
        run_id="test_run",
        model_outputs=[
            ModelOutput(text="", confidence=None)
        ],
        reference_data=[],
        config={}
    )
    
    result = evaluate(input_data)
    
    assert len(result.output_evaluations) == 1
    assert result.output_evaluations[0].correctness_score == 0.0


def test_compute_correctness_score():
    from evaluator.schemas import VerificationResult, ExtractedClaim
    
    verified = VerificationResult(
        claim=ExtractedClaim(text="test", normalized="test", position=0),
        outcome="verified",
        match_score=0.9
    )
    
    uncertain = VerificationResult(
        claim=ExtractedClaim(text="test", normalized="test", position=1),
        outcome="uncertain",
        match_score=0.6
    )
    
    score = _compute_correctness_score([verified, verified, uncertain])
    assert score > 0.5


def test_evaluate_aggregate_metrics():
    input_data = EvaluationInput(
        run_id="test_run",
        model_outputs=[
            ModelOutput(text="The sky is blue.", confidence=0.9),
            ModelOutput(text="The sky is red.", confidence=0.5)
        ],
        reference_data=[
            ReferenceData(ground_truth="The sky is blue", metadata={})
        ],
        config={}
    )
    
    result = evaluate(input_data)
    
    assert "total_outputs" in result.aggregate_metrics
    assert "avg_correctness" in result.aggregate_metrics
    assert "success_rate" in result.aggregate_metrics
    assert result.aggregate_metrics["total_outputs"] == 2.0
