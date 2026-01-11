#!/bin/bash

echo "Testing Example 1: Basic verification (should pass)"
echo "=================================================="
curl -X POST "http://localhost:8000/evaluations" \
  -H "Content-Type: application/json" \
  -d '{
    "reference_data": [
      {"ground_truth": "The sky is blue"},
      {"ground_truth": "The grass is green"},
      {"ground_truth": "Water is essential for life"}
    ],
    "model_outputs": [
      {
        "text": "The sky is blue. The grass is green. Water is essential for life.",
        "confidence": 0.95
      }
    ],
    "config": {}
  }' | python3 -m json.tool

echo ""
echo ""
echo "Testing Example 2: Partial match (should verify)"
echo "=================================================="
curl -X POST "http://localhost:8000/evaluations" \
  -H "Content-Type: application/json" \
  -d '{
    "reference_data": [
      {"ground_truth": "The capital of France is Paris"},
      {"ground_truth": "The Earth orbits the Sun"},
      {"ground_truth": "Python is a programming language"}
    ],
    "model_outputs": [
      {
        "text": "The capital of France is Paris. The Earth orbits around the Sun. Python is indeed a programming language used for software development.",
        "confidence": 0.88
      }
    ],
    "config": {}
  }' | python3 -m json.tool

echo ""
echo ""
echo "Testing Example 3: With errors (should show failures)"
echo "=================================================="
curl -X POST "http://localhost:8000/evaluations" \
  -H "Content-Type: application/json" \
  -d '{
    "reference_data": [
      {"ground_truth": "The speed of light is approximately 299,792,458 meters per second"},
      {"ground_truth": "The human body has 206 bones"},
      {"ground_truth": "Mount Everest is the highest mountain on Earth"}
    ],
    "model_outputs": [
      {
        "text": "The speed of light is 300,000 meters per second. Humans have 200 bones. Mount Everest is the tallest mountain.",
        "confidence": 0.75
      }
    ],
    "config": {}
  }' | python3 -m json.tool
