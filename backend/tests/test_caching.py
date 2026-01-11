import pytest
from backend.caching import SimpleCache, get_cached_evaluation, cache_evaluation


def test_simple_cache_set_get():
    cache = SimpleCache(ttl_seconds=60)
    
    cache.set("key1", "value1")
    assert cache.get("key1") == "value1"
    assert cache.get("nonexistent") is None


def test_simple_cache_expiry():
    cache = SimpleCache(ttl_seconds=0)
    
    cache.set("key1", "value1")
    assert cache.get("key1") is None


def test_evaluation_cache():
    cache_key = "test_key"
    result = {"run_id": "test", "status": "completed"}
    
    assert get_cached_evaluation(cache_key) is None
    
    cache_evaluation(cache_key, result)
    assert get_cached_evaluation(cache_key) == result
