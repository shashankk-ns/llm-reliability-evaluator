from evaluator.calibration import compute_calibration_metrics
from evaluator.schemas import OutputEvaluation, ExtractedClaim, VerificationResult


def test_compute_calibration_metrics_with_confidence():
    evaluations = [
        OutputEvaluation(
            output_id="1",
            correctness_score=0.9,
            claims=[],
            verifications=[],
            confidence=0.8,
            failure_category=None
        ),
        OutputEvaluation(
            output_id="2",
            correctness_score=0.3,
            claims=[],
            verifications=[],
            confidence=0.4,
            failure_category="low_confidence"
        )
    ]
    
    metrics = compute_calibration_metrics(evaluations)
    
    assert metrics is not None
    assert len(metrics.predicted_confidences) == 2
    assert len(metrics.observed_correctness) == 2
    assert metrics.calibration_error >= 0.0
    assert len(metrics.bins) > 0


def test_compute_calibration_metrics_no_confidence():
    evaluations = [
        OutputEvaluation(
            output_id="1",
            correctness_score=0.9,
            claims=[],
            verifications=[],
            confidence=None,
            failure_category=None
        )
    ]
    
    metrics = compute_calibration_metrics(evaluations)
    
    assert metrics is None


def test_compute_calibration_metrics_empty():
    metrics = compute_calibration_metrics([])
    assert metrics is None


def test_calibration_bins_structure():
    evaluations = [
        OutputEvaluation(
            output_id=str(i),
            correctness_score=0.9 if i % 2 == 0 else 0.3,
            claims=[],
            verifications=[],
            confidence=i / 10.0,
            failure_category=None
        )
        for i in range(10)
    ]
    
    metrics = compute_calibration_metrics(evaluations, num_bins=5)
    
    assert metrics is not None
    assert len(metrics.bins) == 5
    for bin_data in metrics.bins:
        assert "bin_min" in bin_data
        assert "bin_max" in bin_data
        assert "avg_predicted" in bin_data
        assert "avg_observed" in bin_data
        assert "count" in bin_data
