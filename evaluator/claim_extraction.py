import re
from typing import List
from .schemas import ExtractedClaim


def normalize_claim(text: str) -> str:
    text = text.strip()
    text = re.sub(r'\s+', ' ', text)
    text = text.lower()
    text = re.sub(r'[^\w\s]', '', text)
    return text


def extract_claims(text: str) -> List[ExtractedClaim]:
    sentences = _split_into_sentences(text)
    claims = []
    
    for idx, sentence in enumerate(sentences):
        sentence = sentence.strip()
        if not sentence or len(sentence) < 3:
            continue
        
        normalized = normalize_claim(sentence)
        if len(normalized) < 3:
            continue
        
        claims.append(ExtractedClaim(
            text=sentence,
            normalized=normalized,
            position=idx
        ))
    
    return claims


def _split_into_sentences(text: str) -> List[str]:
    text = text.strip()
    if not text:
        return []
    
    pattern = r'(?<=[.!?])\s+(?=[A-Z])'
    sentences = re.split(pattern, text)
    
    if not sentences:
        return [text]
    
    cleaned = []
    for sent in sentences:
        sent = sent.strip()
        if sent:
            cleaned.append(sent)
    
    if not cleaned:
        return [text]
    
    return cleaned
