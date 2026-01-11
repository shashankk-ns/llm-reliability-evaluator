#!/bin/bash

curl -X POST "http://localhost:8000/evaluations" \
  -H "Content-Type: application/json" \
  -d '{
    "reference_data": [
      {"ground_truth": "The sky is blue"},
      {"ground_truth": "The grass is green"}
    ],
    "model_outputs": [
      {"text": "The sky is blue. The grass is green.", "confidence": 0.9}
    ],
    "config": {}
  }'
