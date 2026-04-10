import clsx from 'clsx'

export function RiskBadge({ level }) {
  return (
    <span className={clsx({
      'badge-high':   level === 'high',
      'badge-medium': level === 'medium',
      'badge-low':    level === 'low',
    })}>
      {level === 'high' ? '🔴' : level === 'medium' ? '🟡' : '🟢'} {level?.toUpperCase()}
    </span>
  )
}

export function RiskScoreRing({ score, size = 'md' }) {
  const level = score >= 70 ? 'high' : score >= 40 ? 'medium' : 'low'
  const color  = level === 'high' ? '#ef4444' : level === 'medium' ? '#f59e0b' : '#10b981'
  const dim    = size === 'lg' ? 100 : size === 'sm' ? 56 : 72
  const r      = (dim / 2) - 8
  const circ   = 2 * Math.PI * r
  const offset = circ - (score / 100) * circ

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: dim, height: dim }}>
      <svg width={dim} height={dim} className="-rotate-90">
        <circle cx={dim/2} cy={dim/2} r={r} fill="none" stroke="#3f3f5c" strokeWidth="6" />
        <circle cx={dim/2} cy={dim/2} r={r} fill="none" stroke={color} strokeWidth="6"
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round" style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
      </svg>
      <div className="absolute text-center">
        <span className="font-bold text-white" style={{ fontSize: size === 'lg' ? 22 : size === 'sm' ? 12 : 16 }}>
          {Math.round(score)}
        </span>
      </div>
    </div>
  )
}

export function StatCard({ icon, label, value, sub, color = 'text-primary-light' }) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between">
        <div className={`p-2.5 rounded-xl bg-surface ${color} bg-opacity-10`}>{icon}</div>
      </div>
      <div>
        <p className="text-3xl font-bold text-white">{value}</p>
        <p className="text-sm text-gray-400 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-gray-600 mt-1">{sub}</p>}
      </div>
    </div>
  )
}

export function LoadingSpinner({ text = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20">
      <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-gray-400 text-sm">{text}</p>
    </div>
  )
}

export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h2 className="text-xl font-bold text-white">{title}</h2>
        {subtitle && <p className="text-gray-400 text-sm mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function ShapBar({ label, value, maxVal = 20 }) {
  const pct    = Math.min(100, (Math.abs(value) / maxVal) * 100)
  const isRisk = value > 0
  return (
    <div className="flex items-center gap-3 py-1">
      <span className="text-xs text-gray-400 w-40 shrink-0 truncate">{label}</span>
      <div className="flex-1 bg-surface-border rounded-full h-2 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${isRisk ? 'bg-danger' : 'bg-success'}`}
          style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-xs font-mono w-10 text-right ${isRisk ? 'text-danger' : 'text-success'}`}>
        {value > 0 ? '+' : ''}{value.toFixed(1)}
      </span>
    </div>
  )
}
