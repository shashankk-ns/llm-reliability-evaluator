from evaluator.claim_extraction import extract_claims, normalize_claim


def test_normalize_claim():
    assert normalize_claim("The sky is blue.") == "the sky is blue"
    assert normalize_claim("  Multiple   Spaces  ") == "multiple spaces"
    assert normalize_claim("Punctuation! Removed?") == "punctuation removed"


def test_extract_claims_simple():
    text = "The sky is blue. The grass is green."
    claims = extract_claims(text)
    
    assert len(claims) == 2
    assert claims[0].text == "The sky is blue."
    assert claims[1].text == "The grass is green."
    assert claims[0].position == 0
    assert claims[1].position == 1


def test_extract_claims_empty():
    claims = extract_claims("")
    assert len(claims) == 0
    
    claims = extract_claims("   ")
    assert len(claims) == 0


def test_extract_claims_single_sentence():
    text = "This is a single claim."
    claims = extract_claims(text)
    
    assert len(claims) == 1
    assert claims[0].normalized == "this is a single claim"


def test_extract_claims_normalized():
    text = "First claim. Second claim."
    claims = extract_claims(text)
    
    assert all(claim.normalized == claim.normalized.lower() for claim in claims)
    assert all("." not in claim.normalized for claim in claims)
