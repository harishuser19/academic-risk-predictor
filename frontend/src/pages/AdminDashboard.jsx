import { useState, useEffect } from 'react'
import { Routes, Route, NavLink } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import { adminAPI } from '../services/api'
import { StatCard, LoadingSpinner, RiskBadge } from '../components/UI'
import {
  LayoutDashboard, Users, BarChart3, Shield,
  UserPlus, Trash2, ToggleLeft, ToggleRight, AlertCircle
} from 'lucide-react'
import {
  PieChart, Pie, Cell, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend
} from 'recharts'

const NAV = [
  { to: '/admin',          label: 'Overview',       icon: <LayoutDashboard className="w-4 h-4" /> },
  { to: '/admin/users',    label: 'User Management', icon: <Users className="w-4 h-4" />          },
  { to: '/admin/analytics',label: 'Analytics',       icon: <BarChart3 className="w-4 h-4" />      },
]

const COLORS = { high: '#ef4444', medium: '#f59e0b', low: '#10b981' }

// ─── Overview ────────────────────────────────────────────────────────────────
function Overview() {
  const [data, setData]     = useState(null)
  const [dist, setDist]     = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([adminAPI.dashboard(), adminAPI.riskDistribution()])
      .then(([d, r]) => { setData(d.data); setDist(r.data) })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner text="Loading admin overview..." />

  const { summary } = data
  const pieData = [
    { name: 'High Risk',   value: summary.high_risk,   color: COLORS.high   },
    { name: 'Medium Risk', value: summary.medium_risk, color: COLORS.medium },
    { name: 'Low Risk',    value: summary.low_risk,    color: COLORS.low    },
  ]

  const deptData = dist?.departments ? Object.entries(dist.departments).map(([dept, vals]) => ({
    dept: dept.substring(0, 8),
    ...vals,
  })) : []

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Admin Overview</h1>
        <p className="text-gray-400 text-sm mt-1">Institutional analytics and system health</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Users className="w-5 h-5"/>}   label="Total Users"    value={summary.total_users}    color="text-primary-light" />
        <StatCard icon={<Shield className="w-5 h-5"/>}  label="Students"       value={summary.total_students} color="text-blue-400" />
        <StatCard icon={<AlertCircle className="w-5 h-5"/>} label="High Risk"  value={summary.high_risk}      color="text-danger" />
        <StatCard icon={<BarChart3 className="w-5 h-5"/>}   label="Mentors"    value={summary.total_mentors}  color="text-success" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="font-semibold text-white mb-4">Risk Distribution</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                   paddingAngle={4} dataKey="value" label={({ name, value }) => `${name}: ${value}`}
                   labelLine={false}>
                {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#2a2a3f', border: '1px solid #3f3f5c', borderRadius: 10 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold text-white mb-4">Risk by Department</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={deptData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#3f3f5c" />
              <XAxis dataKey="dept" stroke="#6b7280" fontSize={11} />
              <YAxis stroke="#6b7280" fontSize={11} />
              <Tooltip contentStyle={{ background: '#2a2a3f', border: '1px solid #3f3f5c', borderRadius: 10 }} />
              <Legend />
              <Bar dataKey="high"   fill={COLORS.high}   radius={4} name="High"   />
              <Bar dataKey="medium" fill={COLORS.medium} radius={4} name="Medium" />
              <Bar dataKey="low"    fill={COLORS.low}    radius={4} name="Low"    />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

// ─── User Management ─────────────────────────────────────────────────────────
function UserManagement() {
  const [users,   setUsers]   = useState([])
  const [loading, setLoading] = useState(true)
  const [filter,  setFilter]  = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [form,    setForm]    = useState({ name:'', email:'', password:'', role:'student', phone:'' })
  const [err,     setErr]     = useState('')

  const load = () => adminAPI.users().then(r => setUsers(r.data)).finally(() => setLoading(false))
  useEffect(() => { load() }, [])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this user?')) return
    await adminAPI.deleteUser(id)
    load()
  }
  const handleToggle = async (id) => { await adminAPI.toggleActive(id); load() }
  const handleAdd = async e => {
    e.preventDefault(); setErr('')
    try { await adminAPI.createUser(form); setShowAdd(false); setForm({ name:'',email:'',password:'',role:'student',phone:'' }); load() }
    catch(ex) { setErr(ex.response?.data?.detail || 'Error creating user') }
  }

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(filter.toLowerCase()) ||
    u.email.toLowerCase().includes(filter.toLowerCase()))

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">User Management</h1>
          <p className="text-gray-400 text-sm mt-1">{users.length} total users</p>
        </div>
        <button onClick={() => setShowAdd(!showAdd)} className="btn-primary">
          <UserPlus className="w-4 h-4" /> Add User
        </button>
      </div>

      {showAdd && (
        <div className="card animate-slide-up">
          <h3 className="font-semibold text-white mb-4">Create New User</h3>
          {err && <p className="text-red-400 text-sm mb-3">{err}</p>}
          <form onSubmit={handleAdd} className="grid grid-cols-2 gap-4">
            <div><label className="text-xs text-gray-400 mb-1 block">Full Name</label>
              <input required className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
            <div><label className="text-xs text-gray-400 mb-1 block">Email</label>
              <input required type="email" className="input" value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></div>
            <div><label className="text-xs text-gray-400 mb-1 block">Password</label>
              <input required type="password" className="input" value={form.password} onChange={e => setForm({...form, password: e.target.value})} /></div>
            <div><label className="text-xs text-gray-400 mb-1 block">Role</label>
              <select className="input" value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
                <option value="student">Student</option>
                <option value="mentor">Mentor</option>
                <option value="admin">Admin</option>
              </select></div>
            <div><label className="text-xs text-gray-400 mb-1 block">Phone (optional)</label>
              <input className="input" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} /></div>
            <div className="flex items-end gap-2">
              <button type="submit" className="btn-primary flex-1 justify-center">Create</button>
              <button type="button" onClick={() => setShowAdd(false)} className="btn-ghost">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <input className="input mb-4" placeholder="Search users..." value={filter} onChange={e => setFilter(e.target.value)} />
        {loading ? <LoadingSpinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400 border-b border-surface-border">
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">Email</th>
                  <th className="pb-3 pr-4">Role</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {filtered.map(u => (
                  <tr key={u.id} className="hover:bg-surface-border/30 transition-colors">
                    <td className="py-3 pr-4 font-medium text-white">{u.name}</td>
                    <td className="py-3 pr-4 text-gray-400">{u.email}</td>
                    <td className="py-3 pr-4">
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                        u.role==='admin' ? 'bg-purple-900/50 text-purple-300' :
                        u.role==='mentor'? 'bg-blue-900/50 text-blue-300' :
                        'bg-green-900/50 text-green-300'}`}>{u.role}</span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className={`text-xs px-2 py-1 rounded-full ${u.is_active ? 'bg-green-900/30 text-green-400' : 'bg-gray-800 text-gray-500'}`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 flex gap-2">
                      <button onClick={() => handleToggle(u.id)} title="Toggle active"
                        className="text-gray-400 hover:text-primary transition-colors p-1">
                        {u.is_active ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                      </button>
                      <button onClick={() => handleDelete(u.id)} title="Delete"
                        className="text-gray-400 hover:text-danger transition-colors p-1">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  return (
    <div className="flex h-screen bg-[#0f0f1a] overflow-hidden">
      <Sidebar navItems={NAV} title="Admin Panel" />
      <main className="flex-1 overflow-y-auto p-6">
        <Routes>
          <Route index          element={<Overview />}        />
          <Route path="users"   element={<UserManagement />}  />
          <Route path="analytics" element={<Overview />}      />
        </Routes>
      </main>
    </div>
  )
}
