import { useState, useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import { mentorsAPI, predictionsAPI, alertsAPI } from '../services/api'
import { RiskBadge, RiskScoreRing, StatCard, LoadingSpinner, ShapBar } from '../components/UI'
import {
  LayoutDashboard, Users, Activity, Bell, ClipboardList,
  RefreshCw, Send, ChevronRight, AlertTriangle, TrendingUp
} from 'lucide-react'
import InterventionPanel from '../components/InterventionPanel'
import TrajectoryTimeline from '../components/TrajectoryTimeline'

const NAV = [
  { to: '/mentor',              label: 'Dashboard',    icon: <LayoutDashboard className="w-4 h-4"/> },
  { to: '/mentor/students',     label: 'Students',     icon: <Users className="w-4 h-4"/>           },
  { to: '/mentor/interventions',label: 'Interventions',icon: <ClipboardList className="w-4 h-4"/>   },
]

// ─── Overview ─────────────────────────────────────────────────────────────────
function Overview() {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState(false)

  const load = () => mentorsAPI.dashboard().then(r => setData(r.data)).finally(() => setLoading(false))
  useEffect(() => { load() }, [])

  const runBatch = async () => {
    setRunning(true)
    await predictionsAPI.batch()
    await load()
    setRunning(false)
  }

  if (loading) return <LoadingSpinner text="Loading mentor dashboard..." />

  const { summary, high_risk_students, recent_interventions, mentor } = data

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Welcome, {mentor.name}</h1>
          <p className="text-gray-400 text-sm mt-1">Here's your student risk overview</p>
        </div>
        <button onClick={runBatch} disabled={running} className="btn-primary">
          <RefreshCw className={`w-4 h-4 ${running ? 'animate-spin' : ''}`} />
          {running ? 'Running...' : 'Run Predictions'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Users className="w-5 h-5"/>}         label="My Students"   value={summary.total}      color="text-primary-light"/>
        <StatCard icon={<AlertTriangle className="w-5 h-5"/>} label="High Risk"     value={summary.high_risk}  color="text-danger"/>
        <StatCard icon={<Activity className="w-5 h-5"/>}      label="Medium Risk"   value={summary.medium_risk} color="text-warning"/>
        <StatCard icon={<TrendingUp className="w-5 h-5"/>}    label="Low Risk"      value={summary.low_risk}   color="text-success"/>
      </div>

      {/* High risk students */}
      {high_risk_students.length > 0 && (
        <div className="card border-danger/30">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-5 h-5 text-danger" />
            <h3 className="font-semibold text-white">🚨 High Risk Students</h3>
            <span className="badge-high ml-auto">{high_risk_students.length}</span>
          </div>
          <div className="space-y-3">
            {high_risk_students.map(s => (
              <div key={s.id} className="flex items-center gap-4 p-4 bg-red-900/10 border border-red-900/30 rounded-xl hover:border-red-700/50 transition-colors">
                <RiskScoreRing score={s.risk_score} size="sm" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white">{s.name}</p>
                  <p className="text-xs text-gray-400 truncate">{s.explanation}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => alertsAPI.send(s.id)} title="Send Alert"
                    className="p-2 rounded-lg bg-danger/20 text-danger hover:bg-danger/30 transition-colors">
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent interventions */}
      <div className="card">
        <h3 className="font-semibold text-white mb-4">Recent Interventions</h3>
        {recent_interventions.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-6">No interventions yet</p>
        ) : (
          <div className="space-y-2">
            {recent_interventions.map(i => (
              <div key={i.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-border/30 transition-colors">
                <div className={`w-2 h-2 rounded-full ${i.status==='completed'?'bg-success':i.status==='in_progress'?'bg-warning':'bg-gray-500'}`} />
                <div className="flex-1">
                  <span className="text-sm text-white font-medium">{i.student_name}</span>
                  <span className="text-xs text-gray-500 ml-2">{i.type.replace('_',' ')}</span>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  i.status==='completed'?'bg-green-900/30 text-green-400':
                  i.status==='in_progress'?'bg-yellow-900/30 text-yellow-400':
                  'bg-gray-800 text-gray-500'}`}>{i.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Student List + Heatmap ───────────────────────────────────────────────────
function StudentList() {
  const [students, setStudents] = useState([])
  const [selected, setSelected] = useState(null)
  const [loading,  setLoading]  = useState(true)
  const [tab,      setTab]      = useState('heatmap') // heatmap | timeline | interventions

  useEffect(() => {
    mentorsAPI.heatmap().then(r => setStudents(r.data)).finally(() => setLoading(false))
  }, [])

  const METRICS = [
    { key: 'attendance', label: 'Attendance', max: 100 },
    { key: 'score',      label: 'Score',      max: 100 },
    { key: 'submission', label: 'Submission', max: 100 },
    { key: 'gpa',        label: 'GPA',        max: 10  },
    { key: 'lab',        label: 'Lab',        max: 100 },
    { key: 'risk_score', label: 'Risk',       max: 100 },
  ]

  const cellColor = (key, val) => {
    const pct = key === 'gpa' ? (val / 10) * 100 : val
    if (key === 'risk_score') {
      if (pct >= 70) return 'bg-red-800/80'
      if (pct >= 40) return 'bg-yellow-800/80'
      return 'bg-green-800/80'
    }
    if (pct >= 75) return 'bg-green-800/60'
    if (pct >= 50) return 'bg-yellow-800/60'
    return 'bg-red-800/60'
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-white">Students & Heatmap</h1>

      {/* Heatmap */}
      <div className="card overflow-x-auto">
        <h3 className="font-semibold text-white mb-4">Risk Heatmap</h3>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-gray-400">
              <th className="text-left py-2 pr-3 font-medium">Student</th>
              {METRICS.map(m => <th key={m.key} className="px-2 py-2 font-medium">{m.label}</th>)}
              <th className="px-2 py-2">Level</th>
              <th className="px-2 py-2">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {students.map(s => (
              <tr key={s.id} className="hover:bg-surface-border/20 transition-colors cursor-pointer"
                  onClick={() => setSelected(s)}>
                <td className="py-2.5 pr-3 font-medium text-white whitespace-nowrap">{s.name}</td>
                {METRICS.map(m => {
                  const val = m.key === 'gpa' ? s.gpa : s[m.key] ?? s.risk_score
                  return (
                    <td key={m.key} className="px-1 py-2">
                      <div className={`px-2 py-1.5 rounded text-center font-mono font-bold text-white ${cellColor(m.key, val)}`}>
                        {m.key === 'gpa' ? val?.toFixed(1) : Math.round(val ?? 0)}
                      </div>
                    </td>
                  )
                })}
                <td className="px-2 py-2"><RiskBadge level={s.risk_level} /></td>
                <td className="px-2 py-2">
                  <button className="p-1 rounded hover:bg-surface-border text-gray-400 hover:text-white transition-colors">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Student Detail Panel */}
      {selected && (
        <div className="card animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-white text-lg">{selected.name}</h3>
              <p className="text-gray-400 text-sm">{selected.student_id} · {selected.department}</p>
            </div>
            <RiskScoreRing score={selected.risk_score} size="lg" />
          </div>

          <div className="flex gap-2 mb-4">
            {['heatmap','timeline','interventions'].map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${tab===t?'bg-primary text-white':'bg-surface text-gray-400 hover:text-white'}`}>
                {t.charAt(0).toUpperCase()+t.slice(1)}
              </button>
            ))}
          </div>

          {tab === 'heatmap' && (
            <div>
              <p className="text-sm text-gray-300 mb-4 bg-surface-border/50 rounded-xl p-3 italic">
                {selected.shap ? '🔍 ' + Object.entries(selected.shap).map(([k,v]) => `${k.replace(/_/g,' ')}: ${v>0?'+':''}${v}`).join(' | ') : 'No SHAP data'}
              </p>
              <div className="space-y-2">
                {selected.shap && Object.entries(selected.shap).map(([k, v]) => (
                  <ShapBar key={k} label={k.replace(/_/g,' ')} value={v} />
                ))}
              </div>
            </div>
          )}
          {tab === 'timeline'      && <TrajectoryTimeline studentId={selected.id} />}
          {tab === 'interventions' && <InterventionPanel  studentId={selected.id} />}
        </div>
      )}
    </div>
  )
}

export default function MentorDashboard() {
  return (
    <div className="flex h-screen bg-[#0f0f1a] overflow-hidden">
      <Sidebar navItems={NAV} title="Mentor Portal" />
      <main className="flex-1 overflow-y-auto p-6">
        <Routes>
          <Route index               element={<Overview />}    />
          <Route path="students"     element={<StudentList />} />
          <Route path="interventions" element={<InterventionPanel showAll />} />
        </Routes>
      </main>
    </div>
  )
}
