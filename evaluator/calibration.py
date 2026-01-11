from typing import List, Optional
from .schemas import CalibrationMetrics, OutputEvaluation


def compute_calibration_metrics(evaluations: List[OutputEvaluation], num_bins: int = 10) -> Optional[CalibrationMetrics]:
    confidences = []
    correctness = []
    
    for eval_result in evaluations:
        if eval_result.confidence is not None:
            confidences.append(eval_result.confidence)
            correctness.append(1.0 if eval_result.correctness_score >= 0.8 else 0.0)
    
    if not confidences:
        return None
    
    bins = _compute_calibration_bins(confidences, correctness, num_bins)
    calibration_error = _compute_expected_calibration_error(confidences, correctness, bins)
    
    return CalibrationMetrics(
        predicted_confidences=confidences,
        observed_correctness=correctness,
        calibration_error=calibration_error,
        bins=bins
    )


def _compute_calibration_bins(confidences: List[float], correctness: List[float], num_bins: int) -> List[dict]:
    if not confidences:
        return []
    
    bin_width = 1.0 / num_bins
    bins = []
    
    for i in range(num_bins):
        bin_min = i * bin_width
        bin_max = (i + 1) * bin_width if i < num_bins - 1 else 1.0
        
        bin_confidences = []
        bin_correctness = []
        
        for conf, corr in zip(confidences, correctness):
            if bin_min <= conf < bin_max or (i == num_bins - 1 and conf == bin_max):
                bin_confidences.append(conf)
                bin_correctness.append(corr)
        
        if bin_confidences:
            avg_predicted = sum(bin_confidences) / len(bin_confidences)
            avg_observed = sum(bin_correctness) / len(bin_correctness)
            count = len(bin_confidences)
        else:
            avg_predicted = (bin_min + bin_max) / 2
            avg_observed = 0.0
            count = 0
        
        bins.append({
            "bin_min": bin_min,
            "bin_max": bin_max,
            "avg_predicted": avg_predicted,
            "avg_observed": avg_observed,
            "count": count
        })
    
    return bins


def _compute_expected_calibration_error(confidences: List[float], correctness: List[float], bins: List[dict]) -> float:
    if not confidences:
        return 0.0
    
    total_samples = len(confidences)
    if total_samples == 0:
        return 0.0
    
    ece = 0.0
    for bin_data in bins:
        if bin_data["count"] > 0:
            weight = bin_data["count"] / total_samples
            error = abs(bin_data["avg_predicted"] - bin_data["avg_observed"])
            ece += weight * error
    
    return ece
