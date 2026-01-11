from typing import Optional
from .schemas import OutputEvaluation, VerificationResult


def categorize_failure(evaluation: OutputEvaluation) -> Optional[str]:
    if evaluation.error:
        return "evaluation_error"
    
    if evaluation.correctness_score >= 0.8:
        return None
    
    verifications = evaluation.verifications
    if not verifications:
        return "no_claims"
    
    verified_count = sum(1 for v in verifications if v.outcome == "verified")
    contradicted_count = sum(1 for v in verifications if v.outcome == "contradicted")
    unverified_count = sum(1 for v in verifications if v.outcome == "unverified")
    uncertain_count = sum(1 for v in verifications if v.outcome == "uncertain")
    
    total_claims = len(verifications)
    
    if contradicted_count > 0 and contradicted_count >= total_claims * 0.5:
        return "contradiction"
    
    if verified_count == 0 and unverified_count > 0:
        return "unverified_claims"
    
    if uncertain_count >= total_claims * 0.7:
        return "uncertainty"
    
    if verified_count < total_claims * 0.5:
        return "partial_verification"
    
    return "low_confidence"
