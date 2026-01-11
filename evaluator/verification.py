import re
from typing import List, Optional
from .schemas import ExtractedClaim, ReferenceData, VerificationResult


def verify_claim(claim: ExtractedClaim, reference_data: List[ReferenceData]) -> VerificationResult:
    best_match = None
    best_score = 0.0
    best_evidence = None
    
    claim_normalized = claim.normalized
    
    for ref in reference_data:
        ref_normalized = _normalize_reference(ref.ground_truth)
        score = _compute_match_score(claim_normalized, ref_normalized)
        
        if score > best_score:
            best_score = score
            best_match = ref
            best_evidence = ref.ground_truth
    
    outcome = _determine_outcome(best_score)
    
    return VerificationResult(
        claim=claim,
        outcome=outcome,
        match_score=best_score,
        reference_evidence=best_evidence
    )


def _normalize_reference(text: str) -> str:
    text = text.strip().lower()
    text = re.sub(r'\s+', ' ', text)
    text = re.sub(r'[^\w\s]', '', text)
    return text


def _compute_match_score(claim: str, reference: str) -> float:
    if not claim or not reference:
        return 0.0
    
    if claim == reference:
        return 1.0
    
    if claim in reference or reference in claim:
        return 0.9
    
    claim_words = set(claim.split())
    ref_words = set(reference.split())
    
    if not claim_words or not ref_words:
        return 0.0
    
    intersection = claim_words & ref_words
    union = claim_words | ref_words
    
    if not union:
        return 0.0
    
    jaccard = len(intersection) / len(union)
    
    common_ratio = len(intersection) / len(claim_words) if claim_words else 0.0
    
    return (jaccard * 0.6) + (common_ratio * 0.4)


def _determine_outcome(score: float) -> str:
    if score >= 0.8:
        return "verified"
    elif score >= 0.4:
        return "uncertain"
    elif score > 0.0:
        return "unverified"
    else:
        return "contradicted"
