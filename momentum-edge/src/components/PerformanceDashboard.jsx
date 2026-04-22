import { motion } from 'framer-motion'
import { Award, Activity, BarChart3, CheckCircle, XCircle, MinusCircle, Clock, TrendingUp, TrendingDown } from 'lucide-react'

const OUTCOME_COLORS = { WIN: '#00d084', LOSS: '#ff4d6d', BREAKEVEN: '#f59e0b', PENDING: '#64748b' }

const SETUP_LABELS = {
  LIQUIDITY_SWEEP: 'Liq. Sweep',
  BREAKOUT:        'Breakout',
  VWAP_RECLAIM:    'VWAP Reclaim',
}

const TIME_LABELS = { morning: 'Morning', midday: 'Midday', closing: 'Closing' }

function WrBadge({ wr, total }) {
  if (total < 3) return <span className="text-[10px] text-slate-500 italic">few</span>
  const pct   = Math.round(wr * 100)
  const color = pct >= 65 ? '#00d084' : pct >= 50 ? '#f59e0b' : '#ff4d6d'
  return <span className="text-xs font-black tabular-nums" style={{ color }}>{pct}%</span>
}

function WrBar({ wr, total }) {
  if (total < 1) return null
  const pct   = Math.round((wr ?? 0) * 100)
  const color = pct >= 65 ? '#00d084' : pct >= 50 ? '#f59e0b' : '#ff4d6d'
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1 rounded-full bg-white/8 overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
      <span className="text-[10px] font-bold tabular-nums w-8 text-right" style={{ color }}>
        {pct}%
      </span>
    </div>
  )
}

function OutcomeBtn({ outcome, current, onClick }) {
  const Icon  = { WIN: CheckCircle, LOSS: XCircle, BREAKEVEN: MinusCircle }[outcome]
  const color = OUTCOME_COLORS[outcome]
  const active = current === outcome
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-semibold transition-all"
      style={{
        background: active ? `${color}22` : 'transparent',
        border:     `1px solid ${active ? color : '#334155'}`,
        color:      active ? color : '#475569',
      }}
    >
      <Icon size={8} />
      {outcome === 'BREAKEVEN' ? 'B/E' : outcome}
    </button>
  )
}

function SummaryCard({ label, value, sub, color, darkMode }) {
  return (
    <div className={`rounded-xl p-3 text-center ${darkMode ? 'bg-white/4 border border-white/6' : 'bg-white border border-gray-200 shadow-sm'}`}>
      <p className={`text-[9px] uppercase tracking-wider mb-1 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>{label}</p>
      <p className="text-sm font-black tabular-nums leading-tight" style={{ color }}>{value}</p>
      {sub && <p className={`text-[9px] mt-0.5 ${darkMode ? 'text-slate-600' : 'text-slate-400'}`}>{sub}</p>}
    </div>
  )
}

export default function PerformanceDashboard({ tradeLog, stats, darkMode, onMarkOutcome }) {
  if (!stats) return null

  const recent    = [...tradeLog].reverse().slice(0, 6)
  const hasTrades = stats.total > 0

  const pnlColor = stats.totalPnl >= 0 ? '#00d084' : '#ff4d6d'
  const pnlStr   = stats.totalPnl >= 0
    ? `+₹${stats.totalPnl.toLocaleString('en-IN')}`
    : `-₹${Math.abs(stats.totalPnl).toLocaleString('en-IN')}`

  const wrColor = (stats.overallWinRate ?? 0) >= 0.5 ? '#00d084' : '#ff4d6d'
  const wrStr   = stats.overallWinRate != null
    ? `${Math.round(stats.overallWinRate * 100)}%`
    : 'N/A'

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center">
          <BarChart3 size={12} className="text-white" />
        </div>
        <h2 className={`text-xs font-semibold uppercase tracking-widest ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
          Adaptive Performance
        </h2>
        <span className={`text-[10px] px-2 py-0.5 rounded-full ${darkMode ? 'bg-white/5 text-slate-500' : 'bg-gray-100 text-slate-400'}`}>
          {stats.total} completed
        </span>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-5 gap-2 mb-4">
        <SummaryCard label="Overall WR"   value={wrStr}       color={wrColor}   darkMode={darkMode} />
        <SummaryCard label="Total P&L"    value={pnlStr}      color={pnlColor}  darkMode={darkMode} />
        <SummaryCard
          label="Morning"
          value={stats.byTime?.morning?.total >= 1 ? `${Math.round((stats.byTime.morning.winRate ?? 0) * 100)}%` : '—'}
          sub={`${stats.byTime?.morning?.total || 0} trades`}
          color={((stats.byTime?.morning?.winRate ?? 0) >= 0.5) ? '#00d084' : '#f59e0b'}
          darkMode={darkMode}
        />
        <SummaryCard
          label="Midday"
          value={stats.byTime?.midday?.total >= 1 ? `${Math.round((stats.byTime.midday.winRate ?? 0) * 100)}%` : '—'}
          sub={`${stats.byTime?.midday?.total || 0} trades`}
          color={((stats.byTime?.midday?.winRate ?? 0) >= 0.5) ? '#00d084' : '#f59e0b'}
          darkMode={darkMode}
        />
        <SummaryCard
          label="Closing"
          value={stats.byTime?.closing?.total >= 1 ? `${Math.round((stats.byTime.closing.winRate ?? 0) * 100)}%` : '—'}
          sub={`${stats.byTime?.closing?.total || 0} trades`}
          color={((stats.byTime?.closing?.winRate ?? 0) >= 0.5) ? '#00d084' : '#f59e0b'}
          darkMode={darkMode}
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Setup win rates */}
        <div className={`rounded-xl p-4 ${darkMode ? 'bg-white/3 border border-white/6' : 'bg-white border border-gray-200 shadow-sm'}`}>
          <div className="flex items-center gap-2 mb-3">
            <Award size={12} className="text-purple-400" />
            <span className={`text-[11px] font-semibold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Setup Performance
            </span>
          </div>
          <div className="space-y-3">
            {hasTrades
              ? Object.entries(stats.bySetup).map(([type, s]) => (
                  <div key={type}>
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-[11px] font-medium ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>
                        {SETUP_LABELS[type] ?? type}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className={`text-[9px] ${darkMode ? 'text-slate-600' : 'text-slate-400'}`}>
                          {s.wins}W {s.losses}L
                        </span>
                        <WrBadge wr={s.winRate} total={s.total} />
                      </div>
                    </div>
                    <WrBar wr={s.winRate} total={s.total} />
                  </div>
                ))
              : <p className={`text-[11px] text-center py-6 ${darkMode ? 'text-slate-600' : 'text-slate-400'}`}>No completed trades yet</p>
            }
          </div>
        </div>

        {/* Context insights */}
        <div className={`rounded-xl p-4 ${darkMode ? 'bg-white/3 border border-white/6' : 'bg-white border border-gray-200 shadow-sm'}`}>
          <div className="flex items-center gap-2 mb-3">
            <Activity size={12} className="text-blue-400" />
            <span className={`text-[11px] font-semibold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Context Insights
            </span>
          </div>
          <div className="space-y-3">
            {[
              { label: 'Trending Market', stat: stats.context?.trending },
              { label: 'Range Market',    stat: stats.context?.ranging },
              { label: 'Near Resistance', stat: stats.context?.nearResistance },
              { label: 'Near Support',    stat: stats.context?.nearSupport },
            ].map(({ label, stat }) => (
              <div key={label}>
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-[11px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{label}</span>
                  {stat?.total >= 1
                    ? <WrBadge wr={stat.winRate ?? 0} total={stat.total} />
                    : <span className={`text-[10px] ${darkMode ? 'text-slate-600' : 'text-slate-400'}`}>—</span>
                  }
                </div>
                {stat?.total >= 1 && <WrBar wr={stat.winRate ?? 0} total={stat.total} />}
              </div>
            ))}
          </div>
        </div>

        {/* Recent trades */}
        <div className={`rounded-xl p-4 ${darkMode ? 'bg-white/3 border border-white/6' : 'bg-white border border-gray-200 shadow-sm'}`}>
          <div className="flex items-center gap-2 mb-3">
            <Clock size={12} className="text-amber-400" />
            <span className={`text-[11px] font-semibold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Recent Trades
            </span>
          </div>
          <div className="space-y-2">
            {recent.length > 0
              ? recent.map(t => (
                  <div key={t.id} className={`rounded-lg p-2 ${darkMode ? 'bg-white/3' : 'bg-gray-50'}`}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5">
                        {t.direction === 'bullish'
                          ? <TrendingUp size={10} className="text-green-400" />
                          : <TrendingDown size={10} className="text-red-400" />
                        }
                        <span className={`text-[11px] font-bold ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>
                          {t.symbol}
                        </span>
                        <span className={`text-[9px] ${darkMode ? 'text-slate-600' : 'text-slate-400'}`}>
                          {SETUP_LABELS[t.setupType] ?? t.setupType}
                        </span>
                      </div>
                      {t.outcome !== 'PENDING' && (
                        <span className="text-[9px] font-bold" style={{ color: OUTCOME_COLORS[t.outcome] }}>
                          {t.outcome}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {['WIN', 'LOSS', 'BREAKEVEN'].map(o => (
                        <OutcomeBtn key={o} outcome={o} current={t.outcome} onClick={() => onMarkOutcome(t.id, o)} />
                      ))}
                    </div>
                  </div>
                ))
              : <p className={`text-[11px] text-center py-6 ${darkMode ? 'text-slate-600' : 'text-slate-400'}`}>
                  Trades appear here as setups fire
                </p>
            }
          </div>
        </div>
      </div>
    </motion.section>
  )
}
