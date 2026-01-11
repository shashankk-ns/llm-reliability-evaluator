import React from 'react'
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom'
import Overview from './pages/Overview'
import RunsList from './pages/RunsList'
import EvaluationDetail from './pages/EvaluationDetail'
import CreateEvaluation from './pages/CreateEvaluation'
import Comparison from './pages/Comparison'
import ErrorBoundary from './components/ErrorBoundary'

function Navigation() {
  const location = useLocation()
  
  const isActive = (path) => location.pathname === path
  
  return (
    <nav style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
      <Link 
        to="/" 
        style={{ 
          textDecoration: 'none', 
          color: isActive('/') ? '#0066cc' : '#666', 
          fontSize: '0.9375rem',
          fontWeight: isActive('/') ? 600 : 500,
          transition: 'all 0.2s ease',
          borderBottom: isActive('/') ? '2px solid #0066cc' : '2px solid transparent',
          paddingBottom: '0.5rem'
        }}
      >
        Overview
      </Link>
      <Link 
        to="/runs" 
        style={{ 
          textDecoration: 'none', 
          color: isActive('/runs') ? '#0066cc' : '#666', 
          fontSize: '0.9375rem',
          fontWeight: isActive('/runs') ? 600 : 500,
          transition: 'all 0.2s ease',
          borderBottom: isActive('/runs') ? '2px solid #0066cc' : '2px solid transparent',
          paddingBottom: '0.5rem'
        }}
      >
        Runs
      </Link>
      <Link 
        to="/create" 
        style={{ 
          textDecoration: 'none', 
          color: isActive('/create') ? '#0066cc' : '#666', 
          fontSize: '0.9375rem',
          fontWeight: isActive('/create') ? 600 : 500,
          transition: 'all 0.2s ease',
          borderBottom: isActive('/create') ? '2px solid #0066cc' : '2px solid transparent',
          paddingBottom: '0.5rem'
        }}
      >
        New Evaluation
      </Link>
      <Link 
        to="/compare" 
        style={{ 
          textDecoration: 'none', 
          color: isActive('/compare') ? '#0066cc' : '#666', 
          fontSize: '0.9375rem',
          fontWeight: isActive('/compare') ? 600 : 500,
          transition: 'all 0.2s ease',
          borderBottom: isActive('/compare') ? '2px solid #0066cc' : '2px solid transparent',
          paddingBottom: '0.5rem'
        }}
      >
        Compare
      </Link>
    </nav>
  )
}

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <div className="app">
          <header className="header">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h1 style={{ margin: 0 }}>LLM Verification System</h1>
              <Navigation />
            </div>
          </header>
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/runs" element={<RunsList />} />
            <Route path="/create" element={<CreateEvaluation />} />
            <Route path="/compare" element={<Comparison />} />
            <Route path="/evaluations/:runId" element={<EvaluationDetail />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </ErrorBoundary>
  )
}

export default App
