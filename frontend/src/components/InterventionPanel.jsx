import { useState, useEffect } from 'react'
import { interventionsAPI } from '../services/api'
import { LoadingSpinner } from './UI'
import {
  ClipboardList, CheckCircle, Clock, AlertCircle,
  Plus, X, ChevronDown
} from 'lucide-react'

const TYPE_LABELS = {
  check_in:       '📋 Check-In',
  send_resources: '📚 Send Resources',
  flag_counseling:'🏥 Flag Counseling',
  academic_plan:  '📝 Academic Plan',
  parent_meeting: '👨‍👩‍👧 Parent Meeting',
}
const STATUS_COLORS = {
  pending:     'bg-gray-800 text-gray-400',
  in_progress: 'bg-yellow-900/40 text-yellow-400',
  completed:   'bg-green-900/40 text-green-400',
  cancelled:   'bg-red-900/30 text-red-400',
}

export default function InterventionPanel({ studentId, showAll = false }) {
  const [interventions, setInterventions] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ intervention_type: 'check_in', notes: '', scheduled_at: '' })

  const load = () => {
    interventionsAPI.list(studentId)
      .then(r => setInterventions(r.data))
      .finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [studentId])

  const handleCreate = async e => {
    e.preventDefault()
    await interventionsAPI.create({
      student_id: studentId,
      intervention_type: form.intervention_type,
      notes: form.notes,
      scheduled_at: form.scheduled_at || null,
    })
    setShowForm(false)
    setForm({ intervention_type: 'check_in', notes: '', scheduled_at: '' })
    load()
  }

  const handleStatus = async (id, status) => {
    await interventionsAPI.update(id, { status })
    load()
  }

  const handleDelete = async (id) => {
    await interventionsAPI.delete(id)
    load()
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-white">
          Interventions {!showAll && `(${interventions.length})`}
        </h3>
        {studentId && (
          <button onClick={() => setShowForm(!showForm)} className="btn-primary text-sm py-1.5 px-3">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        )}
      </div>

      {/* Quick-action buttons */}
      {studentId && !showForm && (
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(TYPE_LABELS).slice(0,4).map(([type, label]) => (
            <button key={type}
              onClick={async () => {
                await interventionsAPI.create({ student_id: studentId, intervention_type: type, notes: '' })
                load()
              }}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-surface border border-surface-border hover:border-primary/40 text-gray-300 hover:text-white text-xs font-medium transition-all">
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Create form */}
      {showForm && (
        <form onSubmit={handleCreate} className="bg-surface border border-surface-border rounded-xl p-4 space-y-3 animate-slide-up">
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Intervention Type</label>
            <select className="input" value={form.intervention_type}
              onChange={e => setForm({ ...form, intervention_type: e.target.value })}>
              {Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Notes</label>
            <textarea className="input resize-none" rows={2} value={form.notes}
              onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Add notes..." />
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Scheduled At (optional)</label>
            <input type="datetime-local" className="input" value={form.scheduled_at}
              onChange={e => setForm({ ...form, scheduled_at: e.target.value })} />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary text-sm flex-1 justify-center">Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-ghost text-sm">Cancel</button>
          </div>
        </form>
      )}

      {/* List */}
      {interventions.length === 0 ? (
        <p className="text-gray-500 text-sm text-center py-8">No interventions recorded yet.</p>
      ) : (
        <div className="space-y-2">
          {interventions.map(i => (
            <div key={i.id}
              className="flex items-start gap-3 p-3 rounded-xl bg-surface border border-surface-border hover:border-primary/30 transition-colors">
              <div className="mt-0.5">
                {i.status === 'completed' ? <CheckCircle className="w-4 h-4 text-success" /> :
                 i.status === 'in_progress' ? <Clock className="w-4 h-4 text-warning" /> :
                 <AlertCircle className="w-4 h-4 text-gray-500" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-white">
                    {TYPE_LABELS[i.intervention_type] || i.intervention_type}
                  </span>
                  {i.student_name && <span className="text-xs text-gray-500">→ {i.student_name}</span>}
                  <span className={`text-xs px-2 py-0.5 rounded-full ml-auto ${STATUS_COLORS[i.status]}`}>
                    {i.status.replace('_',' ')}
                  </span>
                </div>
                {i.notes && <p className="text-xs text-gray-400 mt-1">{i.notes}</p>}
                <p className="text-xs text-gray-600 mt-1">
                  {new Date(i.created_at).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}
                  {i.scheduled_at && ` · Scheduled: ${new Date(i.scheduled_at).toLocaleDateString()}`}
                </p>
                {/* Status actions */}
                {i.status !== 'completed' && (
                  <div className="flex gap-1.5 mt-2">
                    {i.status === 'pending' && (
                      <button onClick={() => handleStatus(i.id, 'in_progress')}
                        className="text-xs px-2 py-1 rounded-lg bg-yellow-900/20 text-yellow-400 hover:bg-yellow-900/40 transition-colors">
                        Start
                      </button>
                    )}
                    <button onClick={() => handleStatus(i.id, 'completed')}
                      className="text-xs px-2 py-1 rounded-lg bg-green-900/20 text-green-400 hover:bg-green-900/40 transition-colors">
                      Complete
                    </button>
                    <button onClick={() => handleDelete(i.id)}
                      className="text-xs px-2 py-1 rounded-lg bg-red-900/10 text-red-500 hover:bg-red-900/30 transition-colors ml-auto">
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
