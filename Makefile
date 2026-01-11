.PHONY: install test lint format type-check build clean run-backend run-frontend

install:
	pip install -r backend/requirements.txt
	pip install -r backend/requirements-dev.txt
	cd frontend && npm install

test:
	pytest -v --cov=evaluator --cov=backend --cov-report=term-missing

test-evaluator:
	pytest evaluator/tests/ -v

test-backend:
	pytest backend/tests/ -v

lint:
	flake8 evaluator/ backend/ --max-line-length=100
	black --check evaluator/ backend/

format:
	black evaluator/ backend/

type-check:
	mypy evaluator/ backend/ --ignore-missing-imports

build-frontend:
	cd frontend && npm run build

run-backend:
	cd backend && uvicorn backend.api:app --reload --port 8000

run-frontend:
	cd frontend && npm run dev

clean:
	find . -type d -name __pycache__ -exec rm -r {} +
	find . -type f -name "*.pyc" -delete
	find . -type d -name "*.egg-info" -exec rm -r {} +
	rm -rf frontend/dist
	rm -rf frontend/node_modules
	rm -rf .pytest_cache
	rm -rf htmlcov
	rm -rf .coverage
