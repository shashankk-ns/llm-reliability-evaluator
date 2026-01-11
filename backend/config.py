import os
from dataclasses import dataclass
from typing import Dict, Any


@dataclass
class Config:
    evaluation_threshold: float = 0.8
    max_outputs_per_run: int = 1000
    data_directory: str = "data"
    results_directory: str = "data/results"
    inputs_directory: str = "data/inputs"
    enable_calibration: bool = True
    
    @classmethod
    def from_env(cls) -> "Config":
        return cls(
            evaluation_threshold=float(os.getenv("EVALUATION_THRESHOLD", "0.8")),
            max_outputs_per_run=int(os.getenv("MAX_OUTPUTS_PER_RUN", "1000")),
            data_directory=os.getenv("DATA_DIRECTORY", "data"),
            results_directory=os.getenv("RESULTS_DIRECTORY", "data/results"),
            inputs_directory=os.getenv("INPUTS_DIRECTORY", "data/inputs"),
            enable_calibration=os.getenv("ENABLE_CALIBRATION", "true").lower() == "true"
        )


def get_config() -> Config:
    return Config.from_env()
