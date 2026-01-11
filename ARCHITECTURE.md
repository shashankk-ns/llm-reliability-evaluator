# LLM Verification System Architecture

## 1. Architectural Overview

The system consists of four cooperating components: the evaluation engine, orchestration layer, persistence layer, and presentation layer. The evaluation engine is the core system boundary containing all verification logic. The orchestration layer manages evaluation runs, coordinates data movement, and invokes the evaluation engine. The persistence layer stores reference datasets, evaluation configurations, run results, and generated reports. The presentation layer provides a web interface for viewing results and managing evaluation runs.

Data flows unidirectionally from input ingestion through evaluation to report generation. The evaluation engine operates as a pure function: given model outputs and reference data, it produces structured evaluation results. The orchestration layer handles all state management, scheduling, and I/O operations. The presentation layer reads persisted results and never directly invokes evaluation logic. This separation ensures evaluation correctness is independent of how results are stored or displayed.

## 2. Core System Boundary

The evaluation engine is the primary system boundary. It accepts three inputs: model outputs from controlled evaluation runs, reference datasets containing ground truth, and evaluation configuration specifying criteria and thresholds. It produces structured evaluation results containing correctness scores, extracted and verified claims, confidence calibration metrics, failure categorizations, and pattern analysis.

All verification logic must live inside this boundary: claim extraction algorithms, correctness scoring methods, confidence calibration calculations, and failure categorization rules. The evaluation engine must not perform I/O operations, network requests, or state management. It must not depend on the orchestration or presentation layers. It operates on in-memory data structures and returns structured results that can be serialized.

The boundary explicitly excludes: model output generation, reference dataset creation, report formatting for display, job scheduling, and result persistence. These responsibilities belong to supporting services that invoke the evaluation engine but do not contain evaluation logic.

## 3. Supporting Services

The orchestration layer manages evaluation run lifecycle. It accepts run requests, loads reference datasets and configurations from persistence, invokes the evaluation engine with the appropriate inputs, captures evaluation results, generates reports from those results, and persists both results and reports. It handles retries, timeouts, and resource allocation for evaluation runs. It does not contain evaluation logic but coordinates the execution of that logic.

The persistence layer provides storage and retrieval for reference datasets, evaluation configurations, run metadata, evaluation results, and generated reports. It exposes a data access interface that abstracts storage implementation details. It does not perform evaluation or report generation. It serves as the source of truth for all evaluation inputs and outputs, enabling historical comparison and result reproducibility.

The presentation layer renders evaluation results and provides interfaces for run management. It reads persisted results and reports from the persistence layer. It formats data for display, provides filtering and drill-down capabilities, and generates visualizations. It does not invoke the evaluation engine directly. It submits run requests to the orchestration layer and displays results after they are persisted. This ensures the presentation layer cannot affect evaluation correctness.

## 4. Data Flow (Evaluation Run)

An evaluation run begins when the orchestration layer receives a run request containing model output identifiers and a reference dataset identifier. The orchestration layer loads the reference dataset and evaluation configuration from the persistence layer. It validates that all required inputs are present and that the configuration is complete.

The orchestration layer then loads the model outputs, either from the persistence layer if they were pre-stored, or by invoking external model APIs if outputs must be generated on-demand. Once all inputs are available, the orchestration layer invokes the evaluation engine, passing model outputs, reference data, and configuration.

The evaluation engine processes each model output sequentially. For each output, it extracts claims using configured extraction rules. It verifies each claim against the reference data using configured verification methods. It extracts confidence scores if present in the output metadata. It computes correctness scores by comparing verified claims against ground truth. It categorizes failures according to configured failure taxonomies. It aggregates results across all outputs to compute overall metrics and calibration curves.

The evaluation engine returns structured results containing per-output evaluations and aggregate metrics. The orchestration layer receives these results and generates reports by formatting the structured data according to report templates. The orchestration layer persists both the raw evaluation results and the generated reports to the persistence layer. It updates run metadata to indicate completion status.

The presentation layer can then retrieve and display the persisted results. Users can view aggregate metrics, drill into individual output evaluations, filter by failure categories, and compare results across multiple runs.

## 5. Failure Handling Philosophy

The system expects three categories of failures: evaluation engine failures, orchestration failures, and input validation failures. Evaluation engine failures occur when verification logic encounters invalid inputs or encounters errors during processing. These failures must be isolated to individual outputs: if one output fails evaluation, other outputs in the same run continue processing. The evaluation engine returns partial results with explicit failure indicators for outputs that could not be evaluated.

Orchestration failures occur when the orchestration layer cannot complete a run due to resource constraints, timeouts, or persistence layer unavailability. These failures are isolated at the run level: a failed run does not affect other runs. The orchestration layer persists run metadata indicating failure status and, when possible, any partial results that were generated before failure.

Input validation failures occur when required inputs are missing, malformed, or incompatible. These failures are detected before evaluation begins. The orchestration layer rejects invalid run requests and returns validation errors without invoking the evaluation engine.

Partial results are acceptable and expected. A run that evaluates 95 of 100 outputs successfully is considered successful, with the 5 failed outputs explicitly marked in the results. A run that fails during orchestration but has generated partial results should persist those partial results with appropriate status indicators.

Unacceptable failures are those that corrupt persisted data, cause evaluation logic to produce incorrect results silently, or violate the separation between evaluation logic and supporting services. The system must fail explicitly rather than produce incorrect results. Evaluation engine errors must propagate to the orchestration layer rather than being silently ignored.

## 6. Extensibility Constraints

Adding new failure categories, verification methods, or scoring algorithms should be straightforward. These changes require modifications only within the evaluation engine boundary. The evaluation engine's interface remains stable: it accepts inputs and produces results in the same structured format. New evaluation capabilities are encapsulated within the engine without affecting orchestration or presentation layers.

Changing report formats or presentation visualizations should be straightforward. These changes occur in the orchestration layer's report generation or in the presentation layer. They do not affect evaluation correctness.

Modifying the evaluation engine's input or output structure should be deliberately difficult. Changes to the structured data formats require coordinated updates across orchestration, persistence, and presentation layers. This constraint protects system correctness by ensuring evaluation results maintain consistent semantics across the system.

Bypassing the evaluation engine boundary should be impossible. The orchestration layer must not contain evaluation logic. The presentation layer must not perform verification. The persistence layer must not interpret evaluation results. These constraints ensure that evaluation correctness is isolated to a single, testable component.

## 7. Deployment Boundary Assumptions

The evaluation engine, orchestration layer, and persistence layer run server-side. The evaluation engine executes as part of the orchestration layer's process, not as a separate service. The persistence layer may be a database, file system, or object storage service, but its interface is abstracted from the orchestration layer.

The presentation layer runs client-side as a web application. It communicates with the orchestration layer via HTTP APIs. The client-side code handles rendering, user interactions, and data visualization. It does not contain evaluation logic or directly access the persistence layer.

Public deployment constraints affect architecture in three ways. First, the system must handle unauthenticated or minimally authenticated access, which means the orchestration layer must validate and sanitize all inputs. Second, free-tier hosting constraints limit concurrent evaluation runs and batch sizes, which the orchestration layer must enforce through queuing and resource limits. Third, the system must be stateless enough to run on ephemeral infrastructure, which means all persistent state lives in the persistence layer and the orchestration layer can be restarted without losing evaluation capability.
