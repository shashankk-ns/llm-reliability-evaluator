from typing import Optional, Dict, Any
import hashlib
import json
import time


class SimpleCache:
    def __init__(self, ttl_seconds: int = 3600):
        self._cache: Dict[str, tuple[Any, float]] = {}
        self.ttl = ttl_seconds
    
    def _make_key(self, data: Any) -> str:
        serialized = json.dumps(data, sort_keys=True)
        return hashlib.md5(serialized.encode()).hexdigest()
    
    def get(self, key: str) -> Optional[Any]:
        if key not in self._cache:
            return None
        
        value, timestamp = self._cache[key]
        
        if time.time() - timestamp > self.ttl:
            del self._cache[key]
            return None
        
        return value
    
    def set(self, key: str, value: Any):
        self._cache[key] = (value, time.time())
    
    def clear(self):
        self._cache.clear()


_evaluation_cache = SimpleCache(ttl_seconds=3600)


def get_cached_evaluation(cache_key: str) -> Optional[Dict[str, Any]]:
    return _evaluation_cache.get(cache_key)


def cache_evaluation(cache_key: str, result: Dict[str, Any]):
    _evaluation_cache.set(cache_key, result)
