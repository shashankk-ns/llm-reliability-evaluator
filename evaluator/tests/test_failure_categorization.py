from evaluator.failure_categorization import categorize_failure
from evaluator.schemas import OutputEvaluation, ExtractedClaim, VerificationResult


def test_categorize_failure_evaluation_error():
    evaluation = OutputEvaluation(
        output_id="1",
        correctness_score=0.0,
        claims=[],
        verifications=[],
        confidence=None,
        failure_category=None,
        error="Test error"
    )
    
    category = categorize_failure(evaluation)
    assert category == "evaluation_error"


def test_categorize_failure_no_failure():
    verified = VerificationResult(
        claim=ExtractedClaim(text="test", normalized="test", position=0),
        outcome="verified",
        match_score=0.9
    )
    
    evaluation = OutputEvaluation(
        output_id="1",
        correctness_score=0.9,
        claims=[ExtractedClaim(text="test", normalized="test", position=0)],
        verifications=[verified],
        confidence=0.8,
        failure_category=None
    )
    
    category = categorize_failure(evaluation)
    assert category is None


def test_categorize_failure_contradiction():
    contradicted = VerificationResult(
        claim=ExtractedClaim(text="test", normalized="test", position=0),
        outcome="contradicted",
        match_score=0.0
    )
    
    evaluation = OutputEvaluation(
        output_id="1",
        correctness_score=0.2,
        claims=[ExtractedClaim(text="test", normalized="test", position=0)],
        verifications=[contradicted, contradicted],
        confidence=0.5,
        failure_category=None
    )
    
    category = categorize_failure(evaluation)
    assert category == "contradiction"


def test_categorize_failure_unverified_claims():
    unverified = VerificationResult(
        claim=ExtractedClaim(text="test", normalized="test", position=0),
        outcome="unverified",
        match_score=0.3
    )
    
    evaluation = OutputEvaluation(
        output_id="1",
        correctness_score=0.3,
        claims=[ExtractedClaim(text="test", normalized="test", position=0)],
        verifications=[unverified, unverified],
        confidence=0.4,
        failure_category=None
    )
    
    category = categorize_failure(evaluation)
    assert category == "unverified_claims"


def test_categorize_failure_no_claims():
    evaluation = OutputEvaluation(
        output_id="1",
        correctness_score=0.0,
        claims=[],
        verifications=[],
        confidence=None,
        failure_category=None
    )
    
    category = categorize_failure(evaluation)
    assert category == "no_claims"
