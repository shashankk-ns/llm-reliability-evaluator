# System Architecture

The system consists of four components: evaluation engine, orchestration layer, persistence layer, and presentation layer.

The evaluation engine is the core system boundary. It accepts model outputs, reference datasets, and evaluation configuration. It produces structured evaluation results containing correctness scores, verified claims, confidence calibration metrics, and failure categorizations. All verification logic lives within this boundary. The engine operates as a pure function with no I/O or state management.

The orchestration layer manages evaluation run lifecycle. It loads inputs from persistence, invokes the evaluation engine, captures results, generates reports, and persists outputs. It handles retries, timeouts, and resource allocation. It contains no evaluation logic.

The persistence layer stores reference datasets, configurations, run metadata, results, and reports. It abstracts storage implementation and serves as the source of truth for reproducibility.

The presentation layer provides a web interface for viewing results and managing runs. It reads persisted results and submits run requests to the orchestration layer. It does not invoke the evaluation engine directly.

During an evaluation run, the orchestration layer loads inputs, invokes the evaluation engine, receives structured results, generates reports, and persists everything. The evaluation engine processes outputs sequentially: extracting claims, verifying against reference data, computing scores, categorizing failures, and aggregating metrics. The presentation layer then retrieves and displays persisted results.

Failures are isolated at appropriate boundaries. Evaluation engine failures affect individual outputs, not entire runs. Orchestration failures affect individual runs, not the system. Partial results are acceptable and explicitly marked.
