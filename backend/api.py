from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from fastapi.openapi.utils import get_openapi
from typing import List
import time
import logging
import csv
import io
import json
from .orchestration import EvaluationOrchestrator
from .schemas import EvaluationRequest, RunStatus, EvaluationResponse
from .config import get_config

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="LLM Verification API",
    description="Production-oriented system for evaluating LLM outputs with claim-level verification and confidence calibration",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

orchestrator = EvaluationOrchestrator()
config = get_config()

_request_counts = {}
_RATE_LIMIT_WINDOW = 60
_RATE_LIMIT_MAX = 10


@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    client_ip = request.client.host if request.client else "unknown"
    current_time = time.time()
    
    if client_ip not in _request_counts:
        _request_counts[client_ip] = []
    
    _request_counts[client_ip] = [
        ts for ts in _request_counts[client_ip] 
        if current_time - ts < _RATE_LIMIT_WINDOW
    ]
    
    if len(_request_counts[client_ip]) >= _RATE_LIMIT_MAX:
        return JSONResponse(
            status_code=429,
            content={"detail": "Rate limit exceeded. Please try again later."}
        )
    
    _request_counts[client_ip].append(current_time)
    
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    
    response.headers["X-Process-Time"] = str(process_time)
    return response


@app.middleware("http")
async def logging_middleware(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    
    logger.info(
        f"{request.method} {request.url.path} - "
        f"Status: {response.status_code} - "
        f"Time: {process_time:.3f}s"
    )
    
    return response


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )


@app.post("/evaluations", response_model=EvaluationResponse, status_code=status.HTTP_201_CREATED)
def create_evaluation(request: EvaluationRequest):
    try:
        _validate_request(request)
        
        request_dict = {
            "reference_data": [ref for ref in request.reference_data],
            "model_outputs": [output for output in request.model_outputs],
            "config": request.config or {}
        }
        
        run_id = orchestrator.create_run(request_dict)
        run_status = orchestrator.execute_run(run_id)
        
        if run_status.status == "failed":
            return EvaluationResponse(
                run_id=run_id,
                status="failed",
                error=run_status.error
            )
        
        result = orchestrator.get_result(run_id)
        return EvaluationResponse(
            run_id=run_id,
            status="completed",
            result=result
        )
    
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error creating evaluation: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@app.get("/evaluations/{run_id}", response_model=EvaluationResponse)
def get_evaluation(run_id: str):
    run_status = orchestrator.get_status(run_id)
    if not run_status:
        raise HTTPException(status_code=404, detail=f"Evaluation {run_id} not found")
    
    if run_status.status == "completed":
        result = orchestrator.get_result(run_id)
        return EvaluationResponse(
            run_id=run_id,
            status="completed",
            result=result
        )
    
    return EvaluationResponse(
        run_id=run_id,
        status=run_status.status,
        error=run_status.error
    )


@app.get("/evaluations/{run_id}/status", response_model=RunStatus)
def get_evaluation_status(run_id: str):
    run_status = orchestrator.get_status(run_id)
    if not run_status:
        raise HTTPException(status_code=404, detail=f"Evaluation {run_id} not found")
    return run_status


@app.get("/evaluations", response_model=List[str])
def list_evaluations():
    return orchestrator.persistence.list_runs()


@app.get("/evaluations/{run_id}/export/csv")
def export_evaluation_csv(run_id: str):
    run_status = orchestrator.get_status(run_id)
    if not run_status:
        raise HTTPException(status_code=404, detail=f"Evaluation {run_id} not found")
    
    if run_status.status != "completed":
        raise HTTPException(status_code=400, detail="Evaluation not completed")
    
    result = orchestrator.get_result(run_id)
    if not result:
        raise HTTPException(status_code=404, detail="Results not found")
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    writer.writerow([
        "Output ID", "Correctness Score", "Confidence", "Failure Category",
        "Claims Count", "Verified Count", "Error"
    ])
    
    for eval_item in result.get("output_evaluations", []):
        writer.writerow([
            eval_item.get("output_id", ""),
            eval_item.get("correctness_score", 0),
            eval_item.get("confidence", ""),
            eval_item.get("failure_category", ""),
            eval_item.get("claims_count", 0),
            eval_item.get("verified_count", 0),
            eval_item.get("error", "")
        ])
    
    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=evaluation_{run_id[:8]}.csv"}
    )


@app.get("/evaluations/{run_id}/export/json")
def export_evaluation_json(run_id: str):
    run_status = orchestrator.get_status(run_id)
    if not run_status:
        raise HTTPException(status_code=404, detail=f"Evaluation {run_id} not found")
    
    if run_status.status != "completed":
        raise HTTPException(status_code=400, detail="Evaluation not completed")
    
    result = orchestrator.get_result(run_id)
    if not result:
        raise HTTPException(status_code=404, detail="Results not found")
    
    return Response(
        content=json.dumps(result, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": f"attachment; filename=evaluation_{run_id[:8]}.json"}
    )


@app.get("/metrics/summary")
def get_metrics_summary():
    """Get aggregate metrics across all evaluation runs"""
    try:
        run_ids = orchestrator.persistence.list_runs()
        if not run_ids:
            return {
                "total_runs": 0,
                "total_outputs": 0,
                "avg_correctness": 0.0,
                "total_failures": 0,
                "failure_rate": 0.0,
                "runs_by_status": {"completed": 0, "failed": 0, "pending": 0, "running": 0}
            }
        
        total_outputs = 0
        total_failures = 0
        correctness_scores = []
        status_counts = {"completed": 0, "failed": 0, "pending": 0, "running": 0}
        
        for run_id in run_ids:
            status = orchestrator.get_status(run_id)
            if status:
                status_counts[status.status] = status_counts.get(status.status, 0) + 1
                
                if status.status == "completed":
                    result = orchestrator.get_result(run_id)
                    if result:
                        metrics = result.get("aggregate_metrics", {})
                        total_outputs += int(metrics.get("total_outputs", 0))
                        correctness_scores.append(metrics.get("avg_correctness", 0.0))
                        
                        failure_summary = result.get("failure_summary", {})
                        total_failures += sum(failure_summary.values())
        
        avg_correctness = sum(correctness_scores) / len(correctness_scores) if correctness_scores else 0.0
        failure_rate = total_failures / total_outputs if total_outputs > 0 else 0.0
        
        return {
            "total_runs": len(run_ids),
            "total_outputs": total_outputs,
            "avg_correctness": avg_correctness,
            "total_failures": total_failures,
            "failure_rate": failure_rate,
            "runs_by_status": status_counts
        }
    except Exception as e:
        logger.error(f"Error getting metrics summary: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


def _validate_request(request: EvaluationRequest):
    if not request.reference_data:
        raise ValueError("reference_data cannot be empty")
    
    if not request.model_outputs:
        raise ValueError("model_outputs cannot be empty")
    
    if len(request.model_outputs) > config.max_outputs_per_run:
        raise ValueError(f"Exceeds maximum outputs per run: {config.max_outputs_per_run}")
    
    for i, ref in enumerate(request.reference_data):
        if not isinstance(ref, dict):
            raise ValueError(f"reference_data[{i}] must be a dictionary")
        if "ground_truth" not in ref:
            raise ValueError(f"reference_data[{i}] must contain 'ground_truth'")
    
    for i, output in enumerate(request.model_outputs):
        if not isinstance(output, dict):
            raise ValueError(f"model_outputs[{i}] must be a dictionary")
        if "text" not in output:
            raise ValueError(f"model_outputs[{i}] must contain 'text'")
        if "confidence" in output and not isinstance(output["confidence"], (int, float, type(None))):
            raise ValueError(f"model_outputs[{i}].confidence must be a number or null")
