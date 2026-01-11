import React from 'react'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts'

const COLORS = ['#0066cc', '#cc6600', '#cc0000', '#00cc66', '#6600cc', '#cc00cc']

export function CalibrationChart({ calibrationData }) {
  if (!calibrationData || calibrationData.length === 0) return null

  const data = calibrationData.map(bin => ({
    confidence: bin.bin.toFixed(1),
    predicted: (bin.predicted * 100).toFixed(1),
    observed: (bin.observed * 100).toFixed(1),
    samples: bin.count
  }))

  return (
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="colorPredicted" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#0066cc" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="#0066cc" stopOpacity={0}/>
          </linearGradient>
          <linearGradient id="colorObserved" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#cc6600" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="#cc6600" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
        <XAxis 
          dataKey="confidence" 
          label={{ value: 'Confidence Level', position: 'insideBottom', offset: -5 }}
          stroke="#666"
        />
        <YAxis 
          label={{ value: 'Accuracy (%)', angle: -90, position: 'insideLeft' }}
          stroke="#666"
        />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: 'white', 
            border: '1px solid #e5e5e5',
            borderRadius: '8px',
            padding: '10px'
          }}
        />
        <Legend />
        <Area 
          type="monotone" 
          dataKey="predicted" 
          stroke="#0066cc" 
          fillOpacity={1} 
          fill="url(#colorPredicted)"
          name="Predicted Confidence"
        />
        <Area 
          type="monotone" 
          dataKey="observed" 
          stroke="#cc6600" 
          fillOpacity={1} 
          fill="url(#colorObserved)"
          name="Observed Accuracy"
        />
        <Line 
          type="monotone" 
          dataKey="confidence" 
          stroke="#999" 
          strokeDasharray="5 5"
          dot={false}
          name="Perfect Calibration"
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function FailureDistributionChart({ failureData }) {
  if (!failureData || failureData.length === 0) return null

  const data = failureData.map(item => ({
    name: item.category,
    value: item.count
  }))

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
          outerRadius={100}
          fill="#8884d8"
          dataKey="value"
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  )
}

export function TrendChart({ runs }) {
  if (!runs || runs.length === 0) return null

  const data = runs
    .filter(run => run.completedAt)
    .sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt))
    .map((run, idx) => ({
      name: `Run ${idx + 1}`,
      correctness: (run.overallScore * 100).toFixed(1),
      failures: run.failureCount,
      date: new Date(run.completedAt).toLocaleDateString()
    }))

  if (data.length === 0) return null

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
        <XAxis dataKey="name" stroke="#666" />
        <YAxis yAxisId="left" stroke="#0066cc" />
        <YAxis yAxisId="right" orientation="right" stroke="#cc0000" />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: 'white', 
            border: '1px solid #e5e5e5',
            borderRadius: '8px'
          }}
        />
        <Legend />
        <Line 
          yAxisId="left"
          type="monotone" 
          dataKey="correctness" 
          stroke="#0066cc" 
          strokeWidth={2}
          dot={{ fill: '#0066cc', r: 4 }}
          name="Correctness (%)"
        />
        <Line 
          yAxisId="right"
          type="monotone" 
          dataKey="failures" 
          stroke="#cc0000" 
          strokeWidth={2}
          dot={{ fill: '#cc0000', r: 4 }}
          name="Failures"
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function ScoreDistributionChart({ evaluations }) {
  if (!evaluations || evaluations.length === 0) return null

  const bins = [0, 0.2, 0.4, 0.6, 0.8, 1.0]
  const distribution = bins.slice(0, -1).map((min, idx) => {
    const max = bins[idx + 1]
    const count = evaluations.filter(e => {
      const score = e.correctness_score || 0
      return score >= min && score < max
    }).length
    return {
      range: `${(min * 100).toFixed(0)}-${(max * 100).toFixed(0)}%`,
      count
    }
  })

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={distribution} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
        <XAxis dataKey="range" stroke="#666" />
        <YAxis stroke="#666" />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: 'white', 
            border: '1px solid #e5e5e5',
            borderRadius: '8px'
          }}
        />
        <Bar dataKey="count" fill="#0066cc" radius={[8, 8, 0, 0]}>
          {distribution.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[Math.min(index, COLORS.length - 1)]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
