import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listEvaluations, getEvaluation } from '../services/api'
import { CalibrationChart, FailureDistributionChart, TrendChart } from '../components/Charts'

function Overview() {
  const [metrics, setMetrics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [runsData, setRunsData] = useState([])

  useEffect(() => {
    loadMetrics()
  }, [])

  async function loadMetrics() {
    try {
      setLoading(true)
      setError(null)
      
      const runIds = await listEvaluations()
      
      if (runIds.length === 0) {
        setMetrics({
          totalRuns: 0,
          avgCorrectness: 0,
          failureRate: 0,
          lastRunTime: null,
          dominantFailureCategory: null,
          worstRun: null,
          calibrationMisalignment: null,
          calibrationData: null,
          failureDistribution: [],
          primaryRisk: null
        })
        setLoading(false)
        return
      }

      const allRuns = await Promise.all(
        runIds.map(async (id) => {
          const evaluation = await getEvaluation(id)
          return evaluation ? { run_id: id, ...evaluation } : null
        })
      )

      setRunsData(allRuns.filter(e => e !== null))
      const completed = allRuns.filter(e => e && e.status === 'completed' && e.result)
      
      if (completed.length === 0) {
        setMetrics({
          totalRuns: runIds.length,
          avgCorrectness: 0,
          failureRate: 0,
          lastRunTime: null,
          dominantFailureCategory: null,
          worstRun: null,
          calibrationMisalignment: null,
          calibrationData: null,
          failureDistribution: [],
          primaryRisk: null
        })
        setLoading(false)
        return
      }

      const totalOutputs = completed.reduce((sum, e) => 
        sum + (e.result.aggregate_metrics?.total_outputs || 0), 0
      )
      
      const totalFailures = completed.reduce((sum, e) => {
        const failures = Object.values(e.result.failure_summary || {}).reduce((s, v) => s + v, 0)
        return sum + failures
      }, 0)

      const avgCorrectness = completed.length > 0 
        ? completed.reduce((sum, e) => 
            sum + (e.result.aggregate_metrics?.avg_correctness || 0), 0
          ) / completed.length
        : 0

      const failureRate = totalOutputs > 0 ? totalFailures / totalOutputs : 0

      const failureCategoryCounts = {}
      completed.forEach(e => {
        Object.entries(e.result.failure_summary || {}).forEach(([cat, count]) => {
          failureCategoryCounts[cat] = (failureCategoryCounts[cat] || 0) + count
        })
      })
      const dominantFailureCategory = Object.keys(failureCategoryCounts).length > 0
        ? Object.entries(failureCategoryCounts).sort((a, b) => b[1] - a[1])[0][0]
        : null

      const worstRun = completed.length > 0
        ? completed.reduce((worst, e) => {
            const score = e.result.aggregate_metrics?.avg_correctness || 0
            const worstScore = worst?.result?.aggregate_metrics?.avg_correctness || 1
            return score < worstScore ? e : worst
          }, null)
        : null

      let calibrationMisalignment = null
      let calibrationData = null
      const runsWithCalibration = completed.filter(e => e.result.calibration)
      if (runsWithCalibration.length > 0) {
        const avgCalibrationError = runsWithCalibration.reduce((sum, e) => 
          sum + (e.result.calibration?.calibration_error || 0), 0
        ) / runsWithCalibration.length
        calibrationMisalignment = avgCalibrationError > 0.15 ? avgCalibrationError : null
        
        const allBins = []
        runsWithCalibration.forEach(e => {
          if (e.result.calibration?.bins) {
            e.result.calibration.bins.forEach(bin => {
              if (bin.count > 0) {
                allBins.push({
                  predicted: bin.avg_predicted,
                  observed: bin.avg_observed,
                  count: bin.count
                })
              }
            })
          }
        })
        
        if (allBins.length > 0) {
          const binGroups = {}
          allBins.forEach(bin => {
            const binKey = Math.floor(bin.predicted * 10) / 10
            if (!binGroups[binKey]) {
              binGroups[binKey] = { predicted: [], observed: [], count: 0 }
            }
            binGroups[binKey].predicted.push(bin.predicted)
            binGroups[binKey].observed.push(bin.observed)
            binGroups[binKey].count += bin.count
          })
          
          calibrationData = Object.entries(binGroups)
            .map(([key, data]) => ({
              bin: parseFloat(key),
              predicted: data.predicted.reduce((a, b) => a + b, 0) / data.predicted.length,
              observed: data.observed.reduce((a, b) => a + b, 0) / data.observed.length,
              count: data.count
            }))
            .sort((a, b) => a.bin - b.bin)
        }
      }

      const failureDistribution = Object.entries(failureCategoryCounts)
        .map(([cat, count]) => ({ category: cat, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)

      const lastRun = completed[completed.length - 1]
      const lastRunTime = lastRun ? new Date().toISOString() : null

      let primaryRisk = null
      if (calibrationMisalignment && calibrationMisalignment > 0.2) {
        primaryRisk = "Model confidence is poorly calibrated across evaluation runs."
      } else if (failureRate > 0.3) {
        primaryRisk = `High failure rate concentrated in ${dominantFailureCategory || 'multiple categories'}.`
      } else if (avgCorrectness < 0.7) {
        primaryRisk = "Mean correctness below acceptable threshold for deployment."
      } else if (calibrationMisalignment) {
        primaryRisk = "Confidence calibration shows systematic misalignment."
      }

      setMetrics({
        totalRuns: runIds.length,
        avgCorrectness: avgCorrectness,
        failureRate: failureRate,
        lastRunTime: lastRunTime,
        dominantFailureCategory: dominantFailureCategory,
        worstRun: worstRun,
        calibrationMisalignment: calibrationMisalignment,
        calibrationData: calibrationData,
        failureDistribution: failureDistribution,
        primaryRisk: primaryRisk
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="loading">Loading metrics...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container">
        <div className="error">Error: {error}</div>
      </div>
    )
  }

  if (!metrics) {
    return null
  }

  const correctnessClass = metrics.avgCorrectness >= 0.8 ? 'success' : 
                          metrics.avgCorrectness >= 0.5 ? 'warning' : 'error'
  
  const failureClass = metrics.failureRate <= 0.1 ? 'success' :
                      metrics.failureRate <= 0.3 ? 'warning' : 'error'

  return (
    <div className="container">
      <div className="dashboard-layout">
        <div className="dashboard-main">
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: '1fr 1fr', 
            gap: '2rem', 
            marginBottom: '2.5rem' 
          }}>
            <div className="metric-card" style={{ 
              borderLeft: metrics.failureRate > 0.1 ? '5px solid #cc0000' : metrics.failureRate > 0 ? '5px solid #cc6600' : '5px solid #e5e5e5',
              padding: '2.5rem',
              background: metrics.failureRate > 0.1 
                ? 'linear-gradient(135deg, #fffafa 0%, #ffffff 100%)' 
                : 'linear-gradient(135deg, #ffffff 0%, #fafafa 100%)'
            }}>
              <div className="metric-label" style={{ marginBottom: '1.25rem' }}>Failure Rate</div>
              <div className={`metric-value ${failureClass}`} style={{ 
                fontSize: '3.5rem', 
                lineHeight: '1',
                marginBottom: metrics.dominantFailureCategory ? '2rem' : '0'
              }}>
                {(metrics.failureRate * 100).toFixed(1)}%
              </div>
              {metrics.dominantFailureCategory && (
                <div style={{ 
                  marginTop: '2rem', 
                  paddingTop: '2rem', 
                  borderTop: '1px solid rgba(0, 0, 0, 0.06)'
                }}>
                  <div style={{ 
                    fontSize: '0.75rem', 
                    color: '#666', 
                    marginBottom: '0.75rem', 
                    textTransform: 'uppercase', 
                    letterSpacing: '0.1em',
                    fontWeight: 600
                  }}>
                    Dominant Mode
                  </div>
                  <div style={{ 
                    fontSize: '1.25rem', 
                    fontWeight: 700, 
                    color: '#cc6600',
                    letterSpacing: '-0.01em'
                  }}>
                    {metrics.dominantFailureCategory}
                  </div>
                </div>
              )}
            </div>

            <div className="metric-card" style={{ 
              padding: '2.5rem',
              background: 'linear-gradient(135deg, #ffffff 0%, #fafafa 100%)'
            }}>
              <div className="metric-label" style={{ marginBottom: '1.25rem' }}>Mean Correctness</div>
              <div className={`metric-value ${correctnessClass}`} style={{ 
                fontSize: '3.5rem', 
                lineHeight: '1',
                marginBottom: metrics.worstRun && metrics.worstRun.result ? '2rem' : '0'
              }}>
                {(metrics.avgCorrectness * 100).toFixed(1)}%
              </div>
              {metrics.worstRun && metrics.worstRun.result && (
                <div style={{ 
                  marginTop: '2rem', 
                  paddingTop: '2rem', 
                  borderTop: '1px solid rgba(0, 0, 0, 0.06)'
                }}>
                  <div style={{ 
                    fontSize: '0.75rem', 
                    color: '#666', 
                    marginBottom: '0.75rem', 
                    textTransform: 'uppercase', 
                    letterSpacing: '0.1em',
                    fontWeight: 600
                  }}>
                    Lowest Performance
                  </div>
                  <div style={{ 
                    fontSize: '1.25rem', 
                    fontWeight: 700, 
                    color: '#cc0000',
                    letterSpacing: '-0.01em'
                  }}>
                    {((metrics.worstRun.result.aggregate_metrics?.avg_correctness || 0) * 100).toFixed(1)}%
                  </div>
                </div>
              )}
            </div>
          </div>

          {(metrics.calibrationData || metrics.calibrationMisalignment !== null) && (
            <div className="detail-section" style={{ 
              marginBottom: '2rem',
              borderLeft: '5px solid #0066cc',
              background: 'linear-gradient(135deg, #f8fbff 0%, #ffffff 100%)',
              padding: '2rem'
            }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ 
                  fontSize: '0.75rem', 
                  color: '#666', 
                  marginBottom: '0.75rem', 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.1em',
                  fontWeight: 600
                }}>
                  Confidence Calibration
                </div>
                {metrics.calibrationMisalignment !== null && (
                  <div style={{ 
                    fontSize: '1.5rem', 
                    fontWeight: 700, 
                    color: '#0066cc', 
                    marginBottom: '1rem',
                    letterSpacing: '-0.02em'
                  }}>
                    ECE: {metrics.calibrationMisalignment.toFixed(3)}
                  </div>
                )}
              </div>
              
              {metrics.calibrationData && metrics.calibrationData.length > 0 && (
                <div style={{ marginTop: '1.5rem' }}>
                  <CalibrationChart calibrationData={metrics.calibrationData} />
                </div>
              )}
            </div>
          )}

          {metrics.failureDistribution && metrics.failureDistribution.length > 0 && (
            <div className="detail-section" style={{ 
              marginBottom: '2rem',
              padding: '2rem'
            }}>
              <div style={{ 
                fontSize: '0.75rem', 
                color: '#666', 
                marginBottom: '1.5rem', 
                textTransform: 'uppercase', 
                letterSpacing: '0.1em',
                fontWeight: 600
              }}>
                Failure Mode Distribution
              </div>
              <FailureDistributionChart failureData={metrics.failureDistribution} />
            </div>
          )}

          {metrics.primaryRisk && (
            <div style={{ 
              marginBottom: '2rem',
              padding: '1.25rem 1.5rem',
              background: '#fffaf4',
              border: '1px solid #ffd699',
              borderLeft: '4px solid #cc6600',
              borderRadius: '8px',
              fontSize: '0.9375rem',
              color: '#1a1a1a',
              lineHeight: '1.6'
            }}>
              {metrics.primaryRisk}
            </div>
          )}

          {runsData.length > 1 && (
            <div className="detail-section" style={{ 
              marginBottom: '2rem',
              padding: '2rem'
            }}>
              <div style={{ 
                fontSize: '0.75rem', 
                color: '#666', 
                marginBottom: '1.5rem', 
                textTransform: 'uppercase', 
                letterSpacing: '0.1em',
                fontWeight: 600
              }}>
                Performance Trends Over Time
              </div>
              <TrendChart runs={runsData.map(run => ({
                runId: run.run_id,
                overallScore: run.result?.aggregate_metrics?.avg_correctness || 0,
                failureCount: Object.values(run.result?.failure_summary || {}).reduce((s, v) => s + v, 0),
                completedAt: run.completed_at || run.created_at
              }))} />
            </div>
          )}

          {metrics.worstRun && metrics.worstRun.result && (
            <div className="detail-section" style={{ 
              borderLeft: '5px solid #cc0000',
              background: 'linear-gradient(135deg, #fffafa 0%, #ffffff 100%)',
              padding: '2rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '2rem' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ 
                    fontSize: '0.75rem', 
                    color: '#666', 
                    marginBottom: '0.75rem', 
                    textTransform: 'uppercase', 
                    letterSpacing: '0.1em',
                    fontWeight: 600
                  }}>
                    Lowest-Performing Run
                  </div>
                  <div style={{ 
                    fontSize: '2rem', 
                    fontWeight: 700, 
                    color: '#cc0000', 
                    marginBottom: '1.5rem',
                    letterSpacing: '-0.02em'
                  }}>
                    {((metrics.worstRun.result.aggregate_metrics?.avg_correctness || 0) * 100).toFixed(1)}% correctness
                  </div>
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(3, 1fr)', 
                    gap: '2rem', 
                    fontSize: '0.9375rem'
                  }}>
                    <div>
                      <div style={{ 
                        color: '#666', 
                        marginBottom: '0.5rem',
                        fontSize: '0.8125rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        fontWeight: 600
                      }}>
                        Outputs
                      </div>
                      <div style={{ fontWeight: 700, color: '#1a1a1a', fontSize: '1.25rem' }}>
                        {metrics.worstRun.result.aggregate_metrics?.total_outputs || 0}
                      </div>
                    </div>
                    <div>
                      <div style={{ 
                        color: '#666', 
                        marginBottom: '0.5rem',
                        fontSize: '0.8125rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        fontWeight: 600
                      }}>
                        Failures
                      </div>
                      <div style={{ fontWeight: 700, color: '#cc0000', fontSize: '1.25rem' }}>
                        {Object.values(metrics.worstRun.result.failure_summary || {}).reduce((s, v) => s + v, 0)}
                      </div>
                    </div>
                    <div>
                      <div style={{ 
                        color: '#666', 
                        marginBottom: '0.5rem',
                        fontSize: '0.8125rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        fontWeight: 600
                      }}>
                        Run ID
                      </div>
                      <div style={{ 
                        fontFamily: 'monospace', 
                        fontSize: '0.875rem', 
                        color: '#666',
                        fontWeight: 500
                      }}>
                        {metrics.worstRun.run_id?.substring(0, 8)}
                      </div>
                    </div>
                  </div>
                </div>
                <Link 
                  to={`/evaluations/${metrics.worstRun.run_id}`} 
                  className="button"
                  style={{ whiteSpace: 'nowrap', alignSelf: 'flex-start' }}
                >
                  Inspect Run
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="dashboard-sidebar">
          <div className="detail-section" style={{ 
            padding: '2rem',
            background: 'linear-gradient(135deg, #ffffff 0%, #fafafa 100%)'
          }}>
            <div style={{ 
              fontSize: '0.75rem', 
              color: '#666', 
              marginBottom: '1.5rem', 
              textTransform: 'uppercase', 
              letterSpacing: '0.1em',
              fontWeight: 600
            }}>
              Metadata
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              <div>
                <div style={{ 
                  fontSize: '0.875rem', 
                  color: '#666', 
                  marginBottom: '0.75rem',
                  fontWeight: 500
                }}>
                  Total Runs
                </div>
                <div style={{ 
                  fontSize: '2rem', 
                  fontWeight: 700, 
                  color: '#1a1a1a',
                  letterSpacing: '-0.02em'
                }}>
                  {metrics.totalRuns}
                </div>
              </div>
              <div>
                <div style={{ 
                  fontSize: '0.875rem', 
                  color: '#666', 
                  marginBottom: '0.75rem',
                  fontWeight: 500
                }}>
                  Last Run
                </div>
                <div style={{ 
                  fontSize: '1rem', 
                  fontWeight: 600, 
                  color: '#1a1a1a'
                }}>
                  {metrics.lastRunTime ? 
                    new Date(metrics.lastRunTime).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric',
                      year: 'numeric'
                    }) : 
                    'None'}
                </div>
              </div>
            </div>
          </div>

          <div className="detail-section" style={{ 
            padding: '2rem',
            background: 'linear-gradient(135deg, #ffffff 0%, #fafafa 100%)'
          }}>
            <div style={{ 
              fontSize: '0.75rem', 
              color: '#666', 
              marginBottom: '1.5rem', 
              textTransform: 'uppercase', 
              letterSpacing: '0.1em',
              fontWeight: 600
            }}>
              Actions
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <Link 
                to="/create" 
                className="button" 
                style={{ 
                  width: '100%', 
                  textAlign: 'center',
                  padding: '1rem'
                }}
              >
                Define Evaluation
              </Link>
              <Link 
                to="/runs" 
                style={{ 
                  display: 'block', 
                  padding: '1rem', 
                  textAlign: 'center',
                  border: '1px solid #e5e5e5',
                  borderRadius: '8px',
                  fontSize: '0.9375rem',
                  fontWeight: 600,
                  color: '#1a1a1a',
                  textDecoration: 'none',
                  transition: 'all 0.2s ease',
                  background: 'white'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#0066cc';
                  e.currentTarget.style.color = '#0066cc';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.07)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#e5e5e5';
                  e.currentTarget.style.color = '#1a1a1a';
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                View All Runs
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Overview
