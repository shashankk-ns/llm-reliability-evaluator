import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createEvaluation } from '../services/api'

function CreateEvaluation() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [referenceData, setReferenceData] = useState([{ ground_truth: '' }])
  const [modelOutputs, setModelOutputs] = useState([{ text: '', confidence: '' }])

  function addReference() {
    setReferenceData([...referenceData, { ground_truth: '' }])
  }

  function removeReference(index) {
    setReferenceData(referenceData.filter((_, i) => i !== index))
  }

  function updateReference(index, value) {
    const updated = [...referenceData]
    updated[index].ground_truth = value
    setReferenceData(updated)
  }

  function addOutput() {
    setModelOutputs([...modelOutputs, { text: '', confidence: '' }])
  }

  function removeOutput(index) {
    setModelOutputs(modelOutputs.filter((_, i) => i !== index))
  }

  function updateOutput(index, field, value) {
    const updated = [...modelOutputs]
    updated[index][field] = value
    setModelOutputs(updated)
  }

  function validateInputs() {
    const validRefs = referenceData.filter(ref => ref.ground_truth.trim().length > 0)
    const validOutputs = modelOutputs.filter(output => output.text.trim().length > 0)

    if (validRefs.length === 0) {
      return 'At least one reference statement is required'
    }

    if (validRefs.length < 2) {
      return 'Multiple reference statements improve evaluation signal'
    }

    if (validOutputs.length === 0) {
      return 'At least one model output is required'
    }

    const shortRefs = validRefs.filter(ref => ref.ground_truth.trim().length < 10)
    if (shortRefs.length > 0) {
      return 'Reference statements should be substantive (minimum 10 characters)'
    }

    const shortOutputs = validOutputs.filter(output => output.text.trim().length < 10)
    if (shortOutputs.length > 0) {
      return 'Model outputs should be substantive (minimum 10 characters)'
    }

    const invalidConfidence = modelOutputs.filter(output => {
      if (!output.confidence || output.confidence.trim() === '') return false
      const val = parseFloat(output.confidence)
      return isNaN(val) || val < 0 || val > 1
    })
    if (invalidConfidence.length > 0) {
      return 'Confidence values must be between 0.0 and 1.0'
    }

    return null
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const validationError = validateInputs()
    if (validationError) {
      setError(validationError)
      setLoading(false)
      return
    }

    try {
      const request = {
        reference_data: referenceData
          .map(ref => ({ ground_truth: ref.ground_truth.trim() }))
          .filter(ref => ref.ground_truth.trim().length > 0),
        model_outputs: modelOutputs
          .map(output => ({
            text: output.text.trim(),
            confidence: output.confidence && output.confidence.trim() ? parseFloat(output.confidence) : null
          }))
          .filter(output => output.text.trim().length > 0),
        config: {}
      }

      const result = await createEvaluation(request)
      
      if (result.status === 'completed' && result.result) {
        navigate(`/evaluations/${result.run_id}`)
      } else if (result.status === 'failed') {
        setError(result.error || 'Evaluation failed')
        setLoading(false)
      } else {
        navigate(`/evaluations/${result.run_id}`)
      }
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <div className="container" style={{ maxWidth: '1000px' }}>
      <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <a 
          href="/" 
          className="link" 
          onClick={(e) => { e.preventDefault(); navigate('/'); }}
          style={{ fontSize: '0.9375rem', fontWeight: 500 }}
        >
          ← Overview
        </a>
        <span style={{ color: '#999', fontSize: '0.875rem' }}>•</span>
        <span style={{ fontSize: '0.9375rem', color: '#666', fontWeight: 500 }}>Define Evaluation</span>
      </div>

      <div className="detail-section" style={{ padding: '2.5rem' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '2rem', letterSpacing: '-0.01em' }}>Define Evaluation</h2>

        {error && (
          <div className="error" style={{ marginBottom: '1.5rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Reference Statements</h3>
              <span style={{ fontSize: '0.75rem', color: '#666' }}>
                {referenceData.filter(r => r.ground_truth.trim()).length} defined
              </span>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#666', marginBottom: '0.75rem' }}>
              Factual statements that serve as ground truth for verification
            </div>
            {referenceData.map((ref, index) => (
              <div key={index} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input
                  type="text"
                  value={ref.ground_truth}
                  onChange={(e) => updateReference(index, e.target.value)}
                  placeholder="Factual statement"
                  style={{
                    flex: 1,
                    padding: '0.5rem',
                    border: ref.ground_truth.trim().length > 0 && ref.ground_truth.trim().length < 10 
                      ? '1px solid #cc6600' 
                      : '1px solid #e5e5e5',
                    borderRadius: '4px',
                    fontSize: '0.875rem'
                  }}
                />
                {referenceData.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeReference(index)}
                    style={{
                      padding: '0.5rem 1rem',
                      background: 'transparent',
                      color: '#666',
                      border: '1px solid #e5e5e5',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '0.875rem'
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addReference}
              style={{
                marginTop: '0.5rem',
                padding: '0.5rem 1rem',
                background: 'transparent',
                border: '1px solid #e5e5e5',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.875rem',
                color: '#666'
              }}
            >
              + Add reference
            </button>
          </div>

          <div style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Model Outputs</h3>
              <span style={{ fontSize: '0.75rem', color: '#666' }}>
                {modelOutputs.filter(o => o.text.trim()).length} defined
              </span>
            </div>
            {modelOutputs.map((output, index) => (
              <div key={index} style={{ marginBottom: '1rem', padding: '1rem', border: '1px solid #e5e5e5', borderRadius: '4px', backgroundColor: '#fafafa' }}>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <textarea
                    value={output.text}
                    onChange={(e) => updateOutput(index, 'text', e.target.value)}
                    placeholder="Model-generated text"
                    style={{
                      flex: 1,
                      padding: '0.5rem',
                      border: output.text.trim().length > 0 && output.text.trim().length < 10
                        ? '1px solid #cc6600'
                        : '1px solid #e5e5e5',
                      borderRadius: '4px',
                      fontSize: '0.875rem',
                      minHeight: '60px',
                      fontFamily: 'inherit',
                      backgroundColor: '#ffffff'
                    }}
                  />
                  {modelOutputs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeOutput(index)}
                      style={{
                        padding: '0.5rem 1rem',
                        background: 'transparent',
                        color: '#666',
                        border: '1px solid #e5e5e5',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '0.875rem',
                        alignSelf: 'flex-start'
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="number"
                    value={output.confidence}
                    onChange={(e) => updateOutput(index, 'confidence', e.target.value)}
                    placeholder="Confidence (0.0–1.0)"
                    min="0"
                    max="1"
                    step="0.01"
                    style={{
                      width: '140px',
                      padding: '0.5rem',
                      border: '1px solid #e5e5e5',
                      borderRadius: '4px',
                      fontSize: '0.875rem'
                    }}
                  />
                  <span style={{ fontSize: '0.75rem', color: '#666' }}>
                    Optional: model-provided confidence score
                  </span>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={addOutput}
              style={{
                padding: '0.5rem 1rem',
                background: 'transparent',
                border: '1px solid #e5e5e5',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.875rem',
                color: '#666'
              }}
            >
              + Add output
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="button"
            style={{ width: '100%', maxWidth: '300px' }}
          >
            {loading ? 'Running evaluation...' : 'Run Evaluation'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default CreateEvaluation
