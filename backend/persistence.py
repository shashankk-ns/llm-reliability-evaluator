import json
import os
from pathlib import Path
from typing import Optional, Dict, Any, List
from datetime import datetime
from .config import get_config


class PersistenceLayer:
    def __init__(self, config=None):
        self.config = config or get_config()
        self._ensure_directories()
    
    def _ensure_directories(self):
        Path(self.config.results_directory).mkdir(parents=True, exist_ok=True)
        Path(self.config.inputs_directory).mkdir(parents=True, exist_ok=True)
    
    def save_input(self, run_id: str, input_data: Dict[str, Any]) -> None:
        filepath = os.path.join(self.config.inputs_directory, f"{run_id}.json")
        with open(filepath, "w") as f:
            json.dump(input_data, f, indent=2, default=str)
    
    def load_input(self, run_id: str) -> Optional[Dict[str, Any]]:
        filepath = os.path.join(self.config.inputs_directory, f"{run_id}.json")
        if not os.path.exists(filepath):
            return None
        with open(filepath, "r") as f:
            return json.load(f)
    
    def save_result(self, run_id: str, result: Dict[str, Any]) -> None:
        filepath = os.path.join(self.config.results_directory, f"{run_id}.json")
        with open(filepath, "w") as f:
            json.dump(result, f, indent=2, default=str)
    
    def load_result(self, run_id: str) -> Optional[Dict[str, Any]]:
        filepath = os.path.join(self.config.results_directory, f"{run_id}.json")
        if not os.path.exists(filepath):
            return None
        with open(filepath, "r") as f:
            return json.load(f)
    
    def save_status(self, run_id: str, status: Dict[str, Any]) -> None:
        filepath = os.path.join(self.config.results_directory, f"{run_id}_status.json")
        with open(filepath, "w") as f:
            json.dump(status, f, indent=2, default=str)
    
    def load_status(self, run_id: str) -> Optional[Dict[str, Any]]:
        filepath = os.path.join(self.config.results_directory, f"{run_id}_status.json")
        if not os.path.exists(filepath):
            return None
        with open(filepath, "r") as f:
            return json.load(f)
    
    def list_runs(self) -> List[str]:
        results_dir = Path(self.config.results_directory)
        if not results_dir.exists():
            return []
        
        run_ids = set()
        for filepath in results_dir.glob("*_status.json"):
            run_id = filepath.stem.replace("_status", "")
            run_ids.add(run_id)
        
        return sorted(list(run_ids), reverse=True)
