from evaluator.verification import verify_claim, _compute_match_score, _determine_outcome
from evaluator.schemas import ExtractedClaim, ReferenceData


def test_verify_claim_exact_match():
    claim = ExtractedClaim(text="The sky is blue", normalized="the sky is blue", position=0)
    reference = [ReferenceData(ground_truth="The sky is blue", metadata={})]
    
    result = verify_claim(claim, reference)
    
    assert result.outcome == "verified"
    assert result.match_score >= 0.8


def test_verify_claim_partial_match():
    claim = ExtractedClaim(text="The sky is blue", normalized="the sky is blue", position=0)
    reference = [ReferenceData(ground_truth="The sky is blue and clear", metadata={})]
    
    result = verify_claim(claim, reference)
    
    assert result.outcome in ["verified", "uncertain"]
    assert result.match_score > 0.0


def test_verify_claim_no_match():
    claim = ExtractedClaim(text="The sky is red", normalized="the sky is red", position=0)
    reference = [ReferenceData(ground_truth="The sky is blue", metadata={})]
    
    result = verify_claim(claim, reference)
    
    assert result.outcome in ["unverified", "contradicted"]
    assert result.match_score < 0.8


def test_verify_claim_multiple_references():
    claim = ExtractedClaim(text="The sky is blue", normalized="the sky is blue", position=0)
    references = [
        ReferenceData(ground_truth="The grass is green", metadata={}),
        ReferenceData(ground_truth="The sky is blue", metadata={}),
        ReferenceData(ground_truth="The sun is yellow", metadata={})
    ]
    
    result = verify_claim(claim, references)
    
    assert result.outcome == "verified"
    assert result.reference_evidence == "The sky is blue"


def test_compute_match_score_exact():
    score = _compute_match_score("the sky is blue", "the sky is blue")
    assert score == 1.0


def test_compute_match_score_substring():
    score = _compute_match_score("sky is blue", "the sky is blue and clear")
    assert score >= 0.8


def test_compute_match_score_no_overlap():
    score = _compute_match_score("the sky is red", "the grass is green")
    assert score < 0.4


def test_determine_outcome():
    assert _determine_outcome(0.9) == "verified"
    assert _determine_outcome(0.6) == "uncertain"
    assert _determine_outcome(0.3) == "unverified"
    assert _determine_outcome(0.0) == "contradicted"
