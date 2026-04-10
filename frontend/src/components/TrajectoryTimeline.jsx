import { useState, useEffect } from 'react'
import { predictionsAPI } from '../services/api'
import { LoadingSpinner } from './UI'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, ReferenceArea, Legend
} from 'recharts'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="bg-surface-card border border-surface-border rounded-xl p-3 text-sm shadow-xl max-w-xs">
      <p className="font-semibold text-white mb-1">Week {label}</p>
      <p className="text-primary-light font-bold text-lg">{d.score?.toFixed(1)} / 100</p>
      <p className={`text-xs capitalize ${d.risk_level==='high'?'text-danger':d.risk_level==='medium'?'text-warning':'text-success'}`}>
        ● {d.risk_level} risk
      </p>
      {d.human_readable && (
        <p className="text-gray-400 text-xs mt-2 italic border-t border-surface-border pt-2">
          {d.human_readable}
        </p>
      )}
    </div>
  )
}

export default function TrajectoryTimeline({ studentId }) {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!studentId) return
    predictionsAPI.history(studentId)
      .then(r => setHistory(r.data))
      .finally(() => setLoading(false))
  }, [studentId])

  if (loading) return <LoadingSpinner />
  if (history.length === 0) return (
    <p className="text-gray-500 text-sm text-center py-8">
      No prediction history yet. Run predictions to see the trajectory.
    </p>
  )

  const chartData = history.map(h => ({
    week: h.week_number || 0,
    score: h.score,
    risk_level: h.risk_level,
    human_readable: h.human_readable,
  }))

  const avgScore = (history.reduce((a, b) => a + b.score, 0) / history.length).toFixed(1)
  const trend = history.length > 1
    ? history[history.length-1].score - history[0].score
    : 0

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 text-sm">
        <div className="bg-surface rounded-lg px-3 py-1.5">
          <span className="text-gray-400">Avg Risk: </span>
          <span className="text-white font-bold">{avgScore}</span>
        </div>
        <div className={`rounded-lg px-3 py-1.5 ${trend > 5 ? 'bg-red-900/20 text-danger' : trend < -5 ? 'bg-green-900/20 text-success' : 'bg-surface text-gray-400'}`}>
          Trend: {trend > 0 ? '↑' : '↓'} {Math.abs(trend).toFixed(1)}
        </div>
        <span className="text-gray-500 text-xs">{history.length} data points</span>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0}   />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#3f3f5c" />
          <XAxis dataKey="week"  stroke="#6b7280" fontSize={11} label={{ value:'Week', position:'insideBottom', offset:-2, fill:'#6b7280', fontSize:11 }}/>
          <YAxis domain={[0,100]} stroke="#6b7280" fontSize={11} label={{ value:'Risk Score', angle:-90, position:'insideLeft', fill:'#6b7280', fontSize:11 }}/>
          <Tooltip content={<CustomTooltip />} />

          {/* Risk zones */}
          <ReferenceArea y1={70}  y2={100} fill="#ef444415" label={{ value:'High', position:'insideTopRight', fill:'#ef4444', fontSize:10, opacity:0.6 }} />
          <ReferenceArea y1={40}  y2={70}  fill="#f59e0b10" />
          <ReferenceArea y1={0}   y2={40}  fill="#10b98110" />
          <ReferenceLine y={70} stroke="#ef4444" strokeDasharray="4 4" strokeWidth={1} />
          <ReferenceLine y={40} stroke="#f59e0b" strokeDasharray="4 4" strokeWidth={1} />

          <Line
            type="monotone" dataKey="score"
            stroke="#6366f1" strokeWidth={2.5}
            dot={({ cx, cy, payload }) => {
              const c = payload.risk_level==='high'?'#ef4444':payload.risk_level==='medium'?'#f59e0b':'#10b981'
              return <circle key={cx} cx={cx} cy={cy} r={5} fill={c} stroke="#0f0f1a" strokeWidth={2} />
            }}
            activeDot={{ r: 7, strokeWidth: 2, stroke: '#6366f1' }}
          />
        </LineChart>
      </ResponsiveContainer>

      <div className="flex gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-danger inline-block rounded" /> High Risk Zone (≥70)</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-warning inline-block rounded" /> Medium (40–70)</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-success inline-block rounded" /> Low (&lt;40)</span>
      </div>
    </div>
  )
}
