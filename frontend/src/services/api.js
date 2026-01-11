const API_BASE = import.meta.env.VITE_API_URL || '/api';

export async function listEvaluations() {
  const response = await fetch(`${API_BASE}/evaluations`);
  if (!response.ok) {
    throw new Error(`Failed to list evaluations: ${response.statusText}`);
  }
  return response.json();
}

export async function getEvaluation(runId) {
  const response = await fetch(`${API_BASE}/evaluations/${runId}`);
  if (!response.ok) {
    if (response.status === 404) {
      return null;
    }
    throw new Error(`Failed to get evaluation: ${response.statusText}`);
  }
  return response.json();
}

export async function getEvaluationStatus(runId) {
  const response = await fetch(`${API_BASE}/evaluations/${runId}/status`);
  if (!response.ok) {
    if (response.status === 404) {
      return null;
    }
    throw new Error(`Failed to get evaluation status: ${response.statusText}`);
  }
  return response.json();
}

export async function createEvaluation(request) {
  const response = await fetch(`${API_BASE}/evaluations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: response.statusText }));
    throw new Error(error.detail || `Failed to create evaluation: ${response.statusText}`);
  }
  return response.json();
}

export async function exportEvaluationCSV(runId) {
  const response = await fetch(`${API_BASE}/evaluations/${runId}/export/csv`);
  if (!response.ok) {
    throw new Error(`Failed to export CSV: ${response.statusText}`);
  }
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `evaluation_${runId.substring(0, 8)}.csv`;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

export async function exportEvaluationJSON(runId) {
  const response = await fetch(`${API_BASE}/evaluations/${runId}/export/json`);
  if (!response.ok) {
    throw new Error(`Failed to export JSON: ${response.statusText}`);
  }
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `evaluation_${runId.substring(0, 8)}.json`;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}
