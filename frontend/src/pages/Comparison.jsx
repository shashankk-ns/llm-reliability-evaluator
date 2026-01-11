import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { listEvaluations, getEvaluation } from '../services/api'
import { TrendChart, FailureDistributionChart } from '../components/Charts'

function Comparison() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [runs, setRuns] = useState([])
  const [selectedRuns, setSelectedRuns] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    loadRuns()
  }, [])

  useEffect(() => {
    const runIds = searchParams.get('runs')?.split(',').filter(Boolean) || []
    setSelectedRuns(runIds)
  }, [searchParams])

  async function loadRuns() {
    try {
      setLoading(true)
      setError(null)
      
      const runIds = await listEvaluations()
      const runsData = await Promise.all(
        runIds.map(async (id) => {
          const evaluation = await getEvaluation(id)
          if (!evaluation || evaluation.status !== 'completed' || !evaluation.result) {
            return null
          }
          return {
            runId: id,
            ...evaluation
          }
        })
      )

      setRuns(runsData.filter(r => r !== null))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function toggleRun(runId) {
    setSelectedRuns(prev => {
      const newRuns = prev.includes(runId)
        ? prev.filter(id => id !== runId)
        : [...prev, runId]
      
      setSearchParams({ runs: newRuns.join(',') })
      return newRuns
    })
  }

  const selectedRunsData = runs.filter(r => selectedRuns.includes(r.runId))

  if (loading) {
    return (
      <div className="container">
        <div className="loading">Loading runs...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container">
        <div className="error">{error}</div>
      </div>
    )
  }

  return (
    <div className="container">
      <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <Link to="/runs" className="link" style={{ fontSize: '0.9375rem', fontWeight: 500 }}>← Runs</Link>
        <span style={{ color: '#999', fontSize: '0.875rem' }}>•</span>
        <span style={{ fontSize: '0.9375rem', color: '#666', fontWeight: 500 }}>Compare Runs</span>
      </div>

      <div className="detail-section" style={{ marginBottom: '2rem' }}>
        <h2 style={{ marginBottom: '1.5rem' }}>Select Runs to Compare</h2>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', 
          gap: '1rem' 
        }}>
          {runs.map(run => {
            const isSelected = selectedRuns.includes(run.runId)
            const metrics = run.result?.aggregate_metrics || {}
            const failureCount = Object.values(run.result?.failure_summary || {}).reduce((s, v) => s + v, 0)
            
            return (
              <div
                key={run.runId}
                onClick={() => toggleRun(run.runId)}
                style={{
                  padding: '1.5rem',
                  border: `2px solid ${isSelected ? '#0066cc' : '#e5e5e5'}`,
                  borderRadius: '8px',
                  cursor: 'pointer',
                  background: isSelected ? '#f8fbff' : 'white',
                  transition: 'all 0.2s ease'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                  <div style={{ fontFamily: 'monospace', fontSize: '0.875rem', color: '#666' }}>
                    {run.runId.substring(0, 8)}
                  </div>
                  <div style={{
                    width: '20px',
                    height: '20px',
                    border: `2px solid ${isSelected ? '#0066cc' : '#ccc'}`,
                    borderRadius: '4px',
                    background: isSelected ? '#0066cc' : 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {isSelected && (
                      <span style={{ color: 'white', fontSize: '14px' }}>✓</span>
                    )}
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#666', marginBottom: '0.25rem' }}>Correctness</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0066cc' }}>
                      {((metrics.avg_correctness || 0) * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#666', marginBottom: '0.25rem' }}>Failures</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: failureCount > 0 ? '#cc0000' : '#666' }}>
                      {failureCount}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {selectedRunsData.length > 0 && (
        <>
          <div className="detail-section" style={{ marginBottom: '2rem' }}>
            <h2>Comparison Metrics</h2>
            <div className="table-container" style={{ marginTop: '1rem' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Run ID</th>
                    <th>Correctness</th>
                    <th>Failures</th>
                    <th>Outputs</th>
                    <th>Success Rate</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedRunsData.map(run => {
                    const metrics = run.result?.aggregate_metrics || {}
                    const failureCount = Object.values(run.result?.failure_summary || {}).reduce((s, v) => s + v, 0)
                    
                    return (
                      <tr key={run.runId}>
                        <td>
                          <Link 
                            to={`/evaluations/${run.runId}`} 
                            className="link"
                            style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}
                          >
                            {run.runId.substring(0, 8)}
                          </Link>
                        </td>
                        <td>
                          <span className={`badge ${metrics.avg_correctness >= 0.8 ? 'success' : metrics.avg_correctness >= 0.5 ? 'warning' : 'error'}`}>
                            {((metrics.avg_correctness || 0) * 100).toFixed(1)}%
                          </span>
                        </td>
                        <td>{failureCount}</td>
                        <td>{metrics.total_outputs || 0}</td>
                        <td>
                          <span className={`badge ${(metrics.success_rate || 0) >= 0.8 ? 'success' : (metrics.success_rate || 0) >= 0.5 ? 'warning' : 'error'}`}>
                            {((metrics.success_rate || 0) * 100).toFixed(1)}%
                          </span>
                        </td>
                        <td>
                          <Link 
                            to={`/evaluations/${run.runId}`} 
                            className="link"
                            style={{ fontSize: '0.875rem' }}
                          >
                            View Details
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {selectedRunsData.length > 1 && (
            <div className="detail-section" style={{ marginBottom: '2rem' }}>
              <h2>Performance Trend</h2>
              <TrendChart runs={selectedRunsData.map(run => ({
                runId: run.runId,
                overallScore: run.result?.aggregate_metrics?.avg_correctness || 0,
                failureCount: Object.values(run.result?.failure_summary || {}).reduce((s, v) => s + v, 0),
                completedAt: run.completed_at || run.created_at
              }))} />
            </div>
          )}

          {selectedRunsData.length > 0 && (
            <div className="detail-section">
              <h2>Failure Category Comparison</h2>
              <div style={{ marginTop: '1rem' }}>
                {selectedRunsData.map(run => {
                  const failureSummary = run.result?.failure_summary || {}
                  const failureData = Object.entries(failureSummary).map(([cat, count]) => ({
                    category: cat,
                    count
                  })).sort((a, b) => b.count - a.count)

                  if (failureData.length === 0) return null

                  return (
                    <div key={run.runId} style={{ marginBottom: '2rem' }}>
                      <div style={{ 
                        fontSize: '0.875rem', 
                        fontWeight: 600, 
                        marginBottom: '1rem',
                        color: '#666',
                        fontFamily: 'monospace'
                      }}>
                        {run.runId.substring(0, 8)}
                      </div>
                      <FailureDistributionChart failureData={failureData} />
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}

      {selectedRunsData.length === 0 && (
        <div className="detail-section" style={{ textAlign: 'center', padding: '3rem' }}>
          <div style={{ fontSize: '1rem', color: '#666', marginBottom: '0.5rem' }}>
            Select runs from above to compare
          </div>
          <div style={{ fontSize: '0.875rem', color: '#999' }}>
            Choose at least 2 runs to see comparison metrics and visualizations
          </div>
        </div>
      )}
    </div>
  )
}

export default Comparison
