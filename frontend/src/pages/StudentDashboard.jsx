import { useState, useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import { studentsAPI, interventionsAPI } from '../services/api'
import { RiskScoreRing, RiskBadge, LoadingSpinner, ShapBar } from '../components/UI'
import TrajectoryTimeline from '../components/TrajectoryTimeline'
import {
  LayoutDashboard, Target, TrendingUp, BookOpen,
  CheckCircle, Plus, ChevronRight, Award, Star
} from 'lucide-react'
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar,
  ResponsiveContainer, Tooltip
} from 'recharts'

const NAV = [
  { to: '/student',          label: 'My Dashboard', icon: <LayoutDashboard className="w-4 h-4"/> },
  { to: '/student/goals',    label: 'My Goals',      icon: <Target className="w-4 h-4"/>          },
  { to: '/student/progress', label: 'Progress',      icon: <TrendingUp className="w-4 h-4"/>      },
]

// ─── Progress Bar ─────────────────────────────────────────────────────────────
function GoalProgressBar({ goal, onUpdate }) {
  const pct = Math.min(100, (goal.current_value / goal.target_value) * 100)
  const color = goal.is_completed ? 'bg-success' : pct >= 60 ? 'bg-primary' : pct >= 30 ? 'bg-warning' : 'bg-danger'

  return (
    <div className={`card ${goal.is_completed ? 'border-success/30' : ''} transition-all hover:border-primary/40`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            {goal.is_completed && <CheckCircle className="w-4 h-4 text-success" />}
            <h4 className="font-semibold text-white text-sm">{goal.title}</h4>
          </div>
          <p className="text-xs text-gray-500 mt-0.5 capitalize">{goal.metric} · Week {goal.week}</p>
        </div>
        <span className="text-lg font-bold text-white">{Math.round(pct)}%</span>
      </div>
      <div className="h-3 bg-surface rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all duration-1000`}
          style={{ width: `${pct}%` }} />
      </div>
      <div className="flex justify-between text-xs text-gray-500 mt-1">
        <span>Current: {goal.current_value}</span>
        <span>Target: {goal.target_value}</span>
      </div>
    </div>
  )
}

// ─── Overview ─────────────────────────────────────────────────────────────────
function StudentOverview() {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    studentsAPI.myProfile().then(r => setProfile(r.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner text="Loading your dashboard..." />

  const { name, student_id, department, semester, attendance_percentage,
    internal_score_avg, assignment_submission_rate, previous_semester_gpa, lab_score_avg,
    latest_risk } = profile

  const metrics = [
    { label: 'Attendance',  value: attendance_percentage,      full: 100, unit: '%' },
    { label: 'Internals',   value: internal_score_avg,         full: 100, unit: '%' },
    { label: 'Submissions', value: assignment_submission_rate, full: 100, unit: '%' },
    { label: 'GPA',         value: previous_semester_gpa * 10, full: 100, unit: ''  },
    { label: 'Lab Score',   value: lab_score_avg,              full: 100, unit: '%' },
  ]

  const radarData = metrics.map(m => ({ metric: m.label, value: m.value, fullMark: 100 }))

  const riskColor = latest_risk?.risk_level === 'high'   ? 'text-danger' :
                    latest_risk?.risk_level === 'medium' ? 'text-warning' : 'text-success'

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero */}
      <div className="card bg-gradient-to-br from-primary/20 to-purple-900/20 border-primary/30">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-primary/30 flex items-center justify-center text-2xl font-bold text-primary-light border border-primary/40">
            {name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white">Hello, {name?.split(' ')[0]}! 👋</h1>
            <p className="text-gray-400 text-sm">{student_id} · {department} · Semester {semester}</p>
          </div>
          {latest_risk && (
            <div className="text-center">
              <RiskScoreRing score={latest_risk.score} size="lg" />
              <p className={`text-xs font-semibold mt-1 capitalize ${riskColor}`}>
                {latest_risk.risk_level} risk
              </p>
            </div>
          )}
        </div>

        {latest_risk?.human_readable && (
          <div className="mt-4 flex items-start gap-2 bg-black/20 rounded-xl p-3">
            <span className="text-lg">🔍</span>
            <p className="text-sm text-gray-300 italic">{latest_risk.human_readable}</p>
          </div>
        )}
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {metrics.map(m => {
          const pct = m.value
          const ok  = pct >= 75
          return (
            <div key={m.label} className="card p-4 text-center hover:border-primary/40 transition-colors">
              <p className={`text-2xl font-bold ${ok ? 'text-success' : 'text-danger'}`}>
                {m.label === 'GPA' ? (m.value / 10).toFixed(1) : Math.round(m.value)}{m.unit}
              </p>
              <p className="text-xs text-gray-400 mt-1">{m.label}</p>
              <div className="h-1.5 bg-surface rounded-full mt-2 overflow-hidden">
                <div className={`h-full ${ok ? 'bg-success' : 'bg-danger'} rounded-full`}
                     style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
            </div>
          )
        })}
      </div>

      {/* Radar chart */}
      <div className="card">
        <h3 className="font-semibold text-white mb-4">Academic Performance Radar</h3>
        <ResponsiveContainer width="100%" height={260}>
          <RadarChart data={radarData}>
            <PolarGrid stroke="#3f3f5c" />
            <PolarAngleAxis dataKey="metric" tick={{ fill: '#9ca3af', fontSize: 11 }} />
            <Radar name="Score" dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
            <Tooltip contentStyle={{ background:'#2a2a3f', border:'1px solid #3f3f5c', borderRadius:8 }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

// ─── Goals ────────────────────────────────────────────────────────────────────
function GoalTracker() {
  const [profile, setProfile] = useState(null)
  const [goals,   setGoals]   = useState([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [form,    setForm]    = useState({ title:'', target_value: 85, metric:'attendance', week: 14 })

  useEffect(() => {
    studentsAPI.myProfile().then(r => {
      setProfile(r.data)
      return interventionsAPI.goals(r.data.id)
    }).then(r => setGoals(r.data)).finally(() => setLoading(false))
  }, [])

  const handleAdd = async e => {
    e.preventDefault()
    await interventionsAPI.createGoal({ ...form, student_id: profile.id, current_value: 0 })
    const r = await interventionsAPI.goals(profile.id)
    setGoals(r.data)
    setShowAdd(false)
  }

  if (loading) return <LoadingSpinner />

  const completed = goals.filter(g => g.is_completed).length
  const total     = goals.length

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">My Goals</h1>
          <p className="text-gray-400 text-sm mt-1">{completed}/{total} completed · Keep pushing! 💪</p>
        </div>
        <button onClick={() => setShowAdd(!showAdd)} className="btn-primary">
          <Plus className="w-4 h-4" /> New Goal
        </button>
      </div>

      {/* Progress summary */}
      {total > 0 && (
        <div className="card bg-gradient-to-r from-primary/10 to-purple-900/10 border-primary/20">
          <div className="flex items-center gap-4">
            <div className="text-4xl">
              {completed === total ? '🏆' : completed > 0 ? '🎯' : '🚀'}
            </div>
            <div className="flex-1">
              <p className="text-white font-semibold">
                {completed === total ? "All goals achieved! Outstanding!" :
                 completed > 0 ? `${completed} goal(s) achieved. Keep going!` :
                 "You've set your goals. Time to work! 🔥"}
              </p>
              <div className="h-2.5 bg-surface rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-primary to-purple-500 rounded-full transition-all duration-1000"
                  style={{ width: `${total > 0 ? (completed/total)*100 : 0}%` }} />
              </div>
            </div>
            <span className="text-2xl font-bold text-primary-light">
              {total > 0 ? Math.round((completed/total)*100) : 0}%
            </span>
          </div>
        </div>
      )}

      {/* Add goal form */}
      {showAdd && (
        <form onSubmit={handleAdd} className="card animate-slide-up space-y-4">
          <h3 className="font-semibold text-white">Set a New Goal</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="text-xs text-gray-400 mb-1 block">Goal Title</label>
              <input required className="input" placeholder="e.g. Raise attendance to 85%"
                value={form.title} onChange={e => setForm({...form, title: e.target.value})} />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Metric</label>
              <select className="input" value={form.metric} onChange={e => setForm({...form, metric: e.target.value})}>
                <option value="attendance">Attendance (%)</option>
                <option value="score">Internal Score</option>
                <option value="submission">Assignment Submission</option>
                <option value="gpa">GPA (×10)</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Target Value</label>
              <input type="number" required min={1} max={100} className="input"
                value={form.target_value} onChange={e => setForm({...form, target_value: +e.target.value})} />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary flex-1 justify-center">Set Goal</button>
            <button type="button" onClick={() => setShowAdd(false)} className="btn-ghost">Cancel</button>
          </div>
        </form>
      )}

      {/* Goals grid */}
      {goals.length === 0 ? (
        <div className="card text-center py-12">
          <Star className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400">No goals yet. Set your first goal!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map(g => <GoalProgressBar key={g.id} goal={g} />)}
        </div>
      )}
    </div>
  )
}

// ─── Progress ─────────────────────────────────────────────────────────────────
function ProgressView() {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    studentsAPI.myProfile().then(r => setProfile(r.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-white">My Progress Timeline</h1>
      <div className="card">
        <h3 className="font-semibold text-white mb-4">Risk Score Over Time</h3>
        <TrajectoryTimeline studentId={profile.id} />
      </div>
    </div>
  )
}

export default function StudentDashboard() {
  return (
    <div className="flex h-screen bg-[#0f0f1a] overflow-hidden">
      <Sidebar navItems={NAV} title="Student Portal" />
      <main className="flex-1 overflow-y-auto p-6">
        <Routes>
          <Route index          element={<StudentOverview />} />
          <Route path="goals"   element={<GoalTracker />}    />
          <Route path="progress" element={<ProgressView />}  />
        </Routes>
      </main>
    </div>
  )
}
