import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listEvaluations, getEvaluation, getEvaluationStatus } from '../services/api'

function RunsList() {
  const [runs, setRuns] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [sortColumn, setSortColumn] = useState('overallScore')
  const [sortDirection, setSortDirection] = useState('asc')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')

  useEffect(() => {
    loadRuns()
  }, [])

  async function loadRuns() {
    try {
      setLoading(true)
      setError(null)
      
      const runIds = await listEvaluations()
      
      const runsData = await Promise.all(
        runIds.map(async (runId) => {
          const status = await getEvaluationStatus(runId)
          const evaluation = await getEvaluation(runId)
          
          if (!status) return null
          
          const result = evaluation?.result
          const metrics = result?.aggregate_metrics || {}
          const failureSummary = result?.failure_summary || {}
          const failureCount = Object.values(failureSummary).reduce((sum, v) => sum + v, 0)
          
          return {
            runId,
            status: status.status,
            createdAt: status.created_at,
            completedAt: status.completed_at,
            overallScore: metrics.avg_correctness || 0,
            failureCount,
            totalOutputs: metrics.total_outputs || 0,
            failureRate: metrics.total_outputs > 0 ? failureCount / metrics.total_outputs : 0
          }
        })
      )

      const validRuns = runsData.filter(r => r !== null)
      setRuns(validRuns)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function handleSort(column) {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortColumn(column)
      setSortDirection('asc')
    }
  }

  function getFilteredAndSortedRuns() {
    let filtered = runs

    if (searchTerm) {
      filtered = filtered.filter(run => 
        run.runId.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (filterStatus !== 'all') {
      if (filterStatus === 'success') {
        filtered = filtered.filter(run => run.failureCount === 0 && run.overallScore >= 0.8)
      } else if (filterStatus === 'failed') {
        filtered = filtered.filter(run => run.failureCount > 0 || run.overallScore < 0.8)
      }
    }

    const sorted = [...filtered].sort((a, b) => {
      let aVal = a[sortColumn]
      let bVal = b[sortColumn]
      
      if (sortColumn === 'runId') {
        aVal = aVal.toLowerCase()
        bVal = bVal.toLowerCase()
      }
      
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
      return 0
    })
    
    return sorted
  }

  function getScoreClass(score) {
    if (score >= 0.8) return 'success'
    if (score >= 0.5) return 'warning'
    return 'error'
  }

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

  const sortedRuns = getFilteredAndSortedRuns()

  const hasFailures = sortedRuns.some(r => r.failureCount > 0)
  const failedRuns = sortedRuns.filter(r => r.failureCount > 0 || r.overallScore < 0.8)
  const successfulRuns = sortedRuns.filter(r => r.failureCount === 0 && r.overallScore >= 0.8)

  return (
    <div className="container">
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
          <Link to="/" className="link" style={{ fontSize: '0.9375rem', fontWeight: 500 }}>← Overview</Link>
          <span style={{ color: '#999', fontSize: '0.875rem' }}>•</span>
          <span style={{ fontSize: '0.9375rem', color: '#666', fontWeight: 500 }}>All Evaluation Runs</span>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Search by Run ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              padding: '0.5rem 1rem',
              border: '1px solid #e5e5e5',
              borderRadius: '8px',
              fontSize: '0.875rem',
              minWidth: '200px',
              flex: '1 1 200px'
            }}
          />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            style={{
              padding: '0.5rem 1rem',
              border: '1px solid #e5e5e5',
              borderRadius: '8px',
              fontSize: '0.875rem',
              background: 'white',
              cursor: 'pointer'
            }}
          >
            <option value="all">All Runs</option>
            <option value="success">Successful Only</option>
            <option value="failed">With Failures</option>
          </select>
          <Link
            to="/compare"
            className="button"
            style={{ whiteSpace: 'nowrap' }}
          >
            Compare Runs
          </Link>
        </div>
      </div>

      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th onClick={() => handleSort('overallScore')} style={{ width: '12%' }}>
                Correctness {sortColumn === 'overallScore' && (sortDirection === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('failureCount')} style={{ width: '12%' }}>
                Failures {sortColumn === 'failureCount' && (sortDirection === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('totalOutputs')} style={{ width: '10%' }}>
                Outputs {sortColumn === 'totalOutputs' && (sortDirection === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('runId')} style={{ width: '20%' }}>
                Run ID {sortColumn === 'runId' && (sortDirection === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('completedAt')} style={{ width: '20%' }}>
                Completed {sortColumn === 'completedAt' && (sortDirection === 'asc' ? '↑' : '↓')}
              </th>
              <th style={{ width: '10%' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {sortedRuns.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
                  No runs found
                </td>
              </tr>
            ) : (
              <>
                {failedRuns.map((run) => (
                  <tr 
                    key={run.runId}
                    style={{ 
                      backgroundColor: run.overallScore < 0.5 ? '#fff4f4' : run.overallScore < 0.8 ? '#fffaf4' : 'transparent',
                      borderLeft: run.overallScore < 0.5 ? '3px solid #cc0000' : run.overallScore < 0.8 ? '3px solid #cc6600' : 'none'
                    }}
                  >
                    <td>
                      <span className={`badge ${getScoreClass(run.overallScore)}`} style={{ fontWeight: 600 }}>
                        {(run.overallScore * 100).toFixed(1)}%
                      </span>
                    </td>
                    <td style={{ fontWeight: run.failureCount > 0 ? 600 : 400 }}>
                      {run.failureCount > 0 ? run.failureCount : '0'}
                    </td>
                    <td>{run.totalOutputs}</td>
                    <td>
                      <Link to={`/evaluations/${run.runId}`} className="link" style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                        {run.runId.substring(0, 8)}
                      </Link>
                    </td>
                    <td style={{ fontSize: '0.875rem', color: '#666' }}>
                      {run.completedAt ? 
                        new Date(run.completedAt).toLocaleDateString() : 
                        '-'}
                    </td>
                    <td>
                      <span className={`badge ${run.status === 'completed' ? 'success' : 'warning'}`}>
                        {run.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {successfulRuns.map((run) => (
                  <tr 
                    key={run.runId}
                    style={{ 
                      opacity: 0.7,
                      backgroundColor: '#fafafa'
                    }}
                  >
                    <td>
                      <span className={`badge ${getScoreClass(run.overallScore)}`}>
                        {(run.overallScore * 100).toFixed(1)}%
                      </span>
                    </td>
                    <td>0</td>
                    <td>{run.totalOutputs}</td>
                    <td>
                      <Link to={`/evaluations/${run.runId}`} className="link" style={{ fontFamily: 'monospace', fontSize: '0.875rem', color: '#666' }}>
                        {run.runId.substring(0, 8)}
                      </Link>
                    </td>
                    <td style={{ fontSize: '0.875rem', color: '#999' }}>
                      {run.completedAt ? 
                        new Date(run.completedAt).toLocaleDateString() : 
                        '-'}
                    </td>
                    <td>
                      <span className={`badge ${run.status === 'completed' ? 'success' : 'warning'}`}>
                        {run.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default RunsList
