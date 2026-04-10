import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { GraduationCap, Mail, Lock, AlertCircle, Eye, EyeOff } from 'lucide-react'

const DEMO_ACCOUNTS = [
  { role: 'Admin',   email: 'admin@college.edu',   password: 'admin123',  color: 'text-purple-400' },
  { role: 'Mentor',  email: 'mentor@college.edu',  password: 'mentor123', color: 'text-blue-400'   },
  { role: 'Student', email: 'student@college.edu', password: 'student123',color: 'text-green-400'  },
]

export default function LoginPage() {
  const { login } = useAuth()
  const navigate  = useNavigate()

  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [showPwd,  setShowPwd]  = useState(false)
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const role = await login(email, password)
      navigate(role === 'admin' ? '/admin' : role === 'mentor' ? '/mentor' : '/student')
    } catch {
      setError('Invalid email or password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (acc) => { setEmail(acc.email); setPassword(acc.password); setError('') }

  return (
    <div className="min-h-screen gradient-hero flex items-center justify-center p-4">
      {/* Background orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-pulse-slow" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-900/30 rounded-full blur-3xl animate-pulse-slow" style={{animationDelay:'1.5s'}} />
      </div>

      <div className="w-full max-w-md z-10 animate-slide-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/20 border border-primary/40 mb-4">
            <GraduationCap className="w-8 h-8 text-primary-light" />
          </div>
          <h1 className="text-3xl font-bold gradient-text">AcademiQ</h1>
          <p className="text-gray-400 mt-2">AI-Powered Student Risk Predictor</p>
        </div>

        {/* Card */}
        <div className="card">
          <h2 className="text-xl font-semibold text-white mb-6">Sign in to your account</h2>

          {error && (
            <div className="flex items-center gap-2 bg-red-900/30 border border-red-700 text-red-300 rounded-xl px-4 py-3 mb-5 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="you@college.edu" required
                  className="input pl-10" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input id="password" type={showPwd ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)} placeholder="••••••••" required
                  className="input pl-10 pr-10" />
                <button type="button" onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button id="login-btn" type="submit" disabled={loading}
              className="btn-primary w-full justify-center py-3 mt-2">
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Signing in...
                </span>
              ) : 'Sign In'}
            </button>
          </form>

          {/* Demo accounts */}
          <div className="mt-6 pt-6 border-t border-surface-border">
            <p className="text-xs text-gray-500 mb-3 text-center uppercase tracking-wider">Demo Accounts</p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map(acc => (
                <button key={acc.role} onClick={() => fillDemo(acc)}
                  className="flex flex-col items-center gap-1 p-2.5 rounded-xl bg-surface hover:bg-surface-border border border-surface-border hover:border-primary/40 transition-all duration-200">
                  <span className={`text-xs font-bold ${acc.color}`}>{acc.role}</span>
                  <span className="text-[10px] text-gray-500">{acc.password}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-gray-600 text-xs mt-6">
          Academic Risk Predictor v1.0 · Powered by XGBoost + SHAP
        </p>
      </div>
    </div>
  )
}
