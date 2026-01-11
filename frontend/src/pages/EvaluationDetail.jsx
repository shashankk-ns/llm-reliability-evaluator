import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getEvaluation, exportEvaluationCSV, exportEvaluationJSON } from '../services/api'
import { CalibrationChart, ScoreDistributionChart } from '../components/Charts'

function EvaluationDetail() {
  const { runId } = useParams()
  const [evaluation, setEvaluation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    loadEvaluation()
  }, [runId])

  async function loadEvaluation() {
    try {
      setLoading(true)
      setError(null)
      
      const data = await getEvaluation(runId)
      
      if (!data) {
        setError('Evaluation not found')
        return
      }
      
      setEvaluation(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="loading">Loading run details...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container">
        <div className="error">{error}</div>
        <div style={{ marginTop: '1rem' }}>
          <Link to="/runs" className="link">← Runs</Link>
        </div>
      </div>
    )
  }

  if (!evaluation || evaluation.status !== 'completed' || !evaluation.result) {
    return (
      <div className="container">
        <div className="error">
          {evaluation?.error || 'Run not completed or results unavailable'}
        </div>
        <div style={{ marginTop: '1rem' }}>
          <Link to="/runs" className="link">← Runs</Link>
        </div>
      </div>
    )
  }

  const result = evaluation.result
  const metrics = result.aggregate_metrics || {}
  const failureSummary = result.failure_summary || {}
  const outputEvaluations = result.output_evaluations || []

  const failedOutputs = outputEvaluations.filter(e => 
    e.failure_category && e.failure_category !== 'evaluation_error'
  )

  const failedFirst = [...outputEvaluations].sort((a, b) => {
    if (a.failure_category && !b.failure_category) return -1
    if (!a.failure_category && b.failure_category) return 1
    if (a.correctness_score < b.correctness_score) return -1
    return 0
  })

  return (
    <div className="container">
      <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to="/runs" className="link" style={{ fontSize: '0.9375rem', fontWeight: 500 }}>← Runs</Link>
          <span style={{ color: '#999', fontSize: '0.875rem' }}>•</span>
          <span style={{ fontFamily: 'monospace', fontSize: '0.875rem', color: '#666' }}>
            {runId.substring(0, 8)}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => exportEvaluationCSV(runId)}
            className="button"
            style={{ 
              padding: '0.5rem 1rem',
              fontSize: '0.875rem',
              background: 'transparent',
              color: '#0066cc',
              border: '1px solid #0066cc'
            }}
          >
            Export CSV
          </button>
          <button
            onClick={() => exportEvaluationJSON(runId)}
            className="button"
            style={{ 
              padding: '0.5rem 1rem',
              fontSize: '0.875rem',
              background: 'transparent',
              color: '#0066cc',
              border: '1px solid #0066cc'
            }}
          >
            Export JSON
          </button>
        </div>
      </div>

      <div className="detail-section" style={{ padding: '2.5rem' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', letterSpacing: '-0.01em' }}>Run Summary</h2>
        <div className="metrics-grid" style={{ marginTop: '1rem' }}>
          <div className="metric-card">
            <div className="metric-label">Outputs Evaluated</div>
            <div className="metric-value">{metrics.total_outputs || 0}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Mean Correctness</div>
            <div className={`metric-value ${metrics.avg_correctness >= 0.8 ? 'success' : metrics.avg_correctness >= 0.5 ? 'warning' : 'error'}`}>
              {((metrics.avg_correctness || 0) * 100).toFixed(1)}%
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Pass Rate</div>
            <div className={`metric-value ${(metrics.success_rate || 0) >= 0.8 ? 'success' : (metrics.success_rate || 0) >= 0.5 ? 'warning' : 'error'}`}>
              {((metrics.success_rate || 0) * 100).toFixed(1)}%
            </div>
          </div>
        </div>
      </div>

      {Object.keys(failureSummary).length > 0 && (
        <div className="detail-section" style={{ borderLeft: '3px solid #cc6600' }}>
          <h2>Failure Modes</h2>
          <div className="failure-breakdown">
            {Object.entries(failureSummary)
              .sort((a, b) => b[1] - a[1])
              .map(([category, count]) => (
                <div key={category} className="failure-item">
                  <div className="failure-category">{category}</div>
                  <div className="failure-count">{count}</div>
                </div>
              ))}
          </div>
        </div>
      )}

      {result.calibration && (
        <div className="detail-section">
          <h2>Calibration Analysis</h2>
          <div style={{ marginTop: '0.5rem', marginBottom: '1rem' }}>
            <div style={{ fontSize: '0.875rem', color: '#666', marginBottom: '0.5rem' }}>
              Expected Calibration Error: <strong style={{ color: result.calibration.calibration_error > 0.15 ? '#cc0000' : '#666' }}>{result.calibration.calibration_error.toFixed(3)}</strong>
            </div>
            {result.calibration.calibration_error > 0.15 && (
              <div style={{ fontSize: '0.75rem', color: '#cc0000', padding: '0.5rem', backgroundColor: '#ffe6e6', borderRadius: '4px' }}>
                Significant misalignment between predicted confidence and observed correctness
              </div>
            )}
          </div>
          {result.calibration.bins && result.calibration.bins.length > 0 && (
            <CalibrationChart calibrationData={result.calibration.bins.map(bin => ({
              bin: (bin.bin_min + bin.bin_max) / 2,
              predicted: bin.avg_predicted,
              observed: bin.avg_observed,
              count: bin.count
            }))} />
          )}
        </div>
      )}

      {outputEvaluations.length > 0 && (
        <div className="detail-section">
          <h2>Score Distribution</h2>
          <ScoreDistributionChart evaluations={outputEvaluations} />
        </div>
      )}

      <div className="detail-section">
        <h2>Output Results</h2>
        <div style={{ marginTop: '1rem' }}>
          {outputEvaluations.length === 0 ? (
            <div style={{ color: '#666', padding: '1rem' }}>No outputs evaluated</div>
          ) : (
            <div>
              {failedFirst.slice(0, 50).map((output, idx) => (
                <div 
                  key={idx} 
                  style={{ 
                    marginBottom: '0.75rem', 
                    padding: '1rem', 
                    border: output.failure_category 
                      ? (output.correctness_score < 0.5 ? '1px solid #cc0000' : '1px solid #cc6600')
                      : '1px solid #e5e5e5',
                    borderRadius: '4px',
                    backgroundColor: output.failure_category 
                      ? (output.correctness_score < 0.5 ? '#fff4f4' : '#fffaf4')
                      : '#ffffff',
                    borderLeft: output.failure_category ? '3px solid' : 'none',
                    borderLeftColor: output.correctness_score < 0.5 ? '#cc0000' : output.failure_category ? '#cc6600' : 'transparent'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', alignItems: 'center' }}>
                    <div style={{ fontFamily: 'monospace', fontSize: '0.875rem', color: '#666' }}>{output.output_id}</div>
                    <div>
                      <span className={`badge ${output.correctness_score >= 0.8 ? 'success' : output.correctness_score >= 0.5 ? 'warning' : 'error'}`} style={{ fontWeight: 600 }}>
                        {(output.correctness_score * 100).toFixed(1)}%
                      </span>
                      {output.failure_category && (
                        <span className="badge error" style={{ marginLeft: '0.5rem' }}>
                          {output.failure_category}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#666', display: 'flex', gap: '1rem' }}>
                    <span>Claims: {output.claims_count || 0}</span>
                    <span>Verified: {output.verified_count || 0}</span>
                    {output.confidence !== null && (
                      <span>Confidence: {(output.confidence * 100).toFixed(1)}%</span>
                    )}
                  </div>
                  {output.error && (
                    <div style={{ marginTop: '0.5rem', color: '#cc0000', fontSize: '0.875rem' }}>
                      {output.error}
                    </div>
                  )}
                </div>
              ))}
              {outputEvaluations.length > 50 && (
                <div style={{ color: '#666', padding: '1rem', textAlign: 'center', fontSize: '0.875rem' }}>
                  Showing 50 of {outputEvaluations.length} outputs (failures prioritized)
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default EvaluationDetail
