# Deployment Architecture

The system is deployed as two separate services: a backend API and a frontend web interface. Both services are designed to run on free-tier hosting platforms with minimal resource requirements.

## Architecture

The backend operates as a stateless API service that processes evaluation requests and persists results to local file storage. The frontend is a static web application that communicates with the backend via HTTP APIs.

Communication between frontend and backend is configured through environment variables. The frontend reads the backend API URL from `VITE_API_URL` at build time. In production, this should be set to the publicly accessible backend URL.

## Environment Configuration

### Backend

The backend uses the following environment variables:

- `PORT`: Server port (default: 8000)
- `EVALUATION_THRESHOLD`: Default correctness threshold (default: 0.8)
- `MAX_OUTPUTS_PER_RUN`: Maximum outputs per evaluation run (default: 1000)
- `DATA_DIRECTORY`: Base directory for data storage (default: data)
- `RESULTS_DIRECTORY`: Directory for evaluation results (default: data/results)
- `INPUTS_DIRECTORY`: Directory for evaluation inputs (default: data/inputs)
- `ENABLE_CALIBRATION`: Enable confidence calibration (default: true)

### Frontend

The frontend requires one environment variable set at build time:

- `VITE_API_URL`: Backend API base URL (default: /api for development proxy)

## Deployment Topology

The backend and frontend are deployed independently. The frontend is built as a static site and can be served by any static hosting service. The backend runs as a lightweight Python service.

For free-tier hosting, the backend typically runs on platforms that support Python applications with file system persistence. The frontend can be deployed to any static hosting service that supports environment variables at build time.

## Free-Tier Constraints

The deployment is designed to operate within free-tier limitations:

- **Cold starts**: The backend may experience cold start delays on free-tier hosting. Evaluation requests may take longer during initial startup.

- **Compute limits**: Evaluation runs are processed synchronously. Large evaluation runs may exceed timeout limits on free-tier platforms.

- **Storage**: Results are persisted to local file storage. On ephemeral file systems, data may be lost on service restart. This is acceptable for inspection purposes.

- **Rate limits**: The system does not implement rate limiting. Free-tier hosting platforms may impose their own rate limits that affect availability.

- **Concurrent requests**: Free-tier hosting typically limits concurrent requests. Multiple simultaneous evaluation requests may queue or timeout.

## Error Handling

The system handles errors at multiple levels:

- Invalid API requests return HTTP 400 with clear error messages
- Internal errors return HTTP 500 without exposing stack traces
- Frontend displays user-friendly error messages for API failures
- Evaluation failures are captured in run status and do not crash the service

## Known Limitations

Due to free-tier hosting constraints:

- Evaluation results may be lost on service restart if using ephemeral storage
- Large evaluation runs may timeout before completion
- Cold starts may cause initial requests to fail or timeout
- No persistent storage guarantees across deployments
- No authentication or access control
- No rate limiting or request queuing

The system is designed for inspection and evaluation purposes, not production workloads. It fails gracefully under load and provides clear error feedback when limits are exceeded.
