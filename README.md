# LLM Evaluation System

Pre-deployment evaluation system for assessing large language model outputs. Evaluates factual correctness through claim-level verification, measures confidence calibration, and categorizes failure modes to support deployment decisions.

## Purpose

This system processes model outputs from controlled evaluation runs against reference datasets. It extracts atomic claims, verifies them against ground truth, computes calibration metrics, and generates structured reports. The system does not generate or modify model outputs. It operates as a batch evaluation tool for pre-deployment analysis.

## Architecture

The system separates evaluation logic from orchestration and presentation. The evaluation engine contains pure functions for claim extraction, verification, and calibration. The orchestration layer manages run lifecycle and persistence. The frontend provides visualization and run management. This separation ensures evaluation correctness is independent of storage and display.

## Scope

The system evaluates outputs from controlled runs and produces metrics and reports. It does not serve as a real-time production guardrail, does not generate synthetic test data, and does not integrate with model serving infrastructure. It is designed for batch evaluation before deployment.

## Implementation

Built with Python and FastAPI for the backend, React for the frontend. Uses file-based persistence with an abstraction layer that allows migration to databases. Docker containers are provided for deployment. The API is documented with OpenAPI.

## Author

N S Shashank
Email: shashank.sriram.contact@gmail.com  
GitHub: https://github.com/shashankk-ns  
LinkedIn: https://www.linkedin.com/in/shashank-n-s/
