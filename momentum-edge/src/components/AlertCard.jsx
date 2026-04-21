import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown, CheckCircle, Circle, Clock, Target, ShieldAlert, Layers } from 'lucide-react'

function timeAgo(iso) {
  const diff = Math.floor((Date.now() - new Date(iso)) / 60000)
  if (diff < 1) return 'Just now'
  if (diff === 1) return '1 min ago'
  return `${diff} min ago`
}

function StrengthDots({ confidence }) {
  const filled = Math.round(confidence * 5)
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(i => (
        <span
          key={i}
          className={`w-2 h-2 rounded-full transition-all duration-300 ${
            i <= filled ? 'bg-current' : 'opacity-20 bg-current'
          }`}
        />
      ))}
    </div>
  )
}

export default function AlertCard({ alert, darkMode }) {
  const isBull       = alert.direction === 'bullish'
  const color        = isBull ? '#00d084' : '#ff4d6d'
  const glowClass    = isBull ? 'animate-pulse_glow_green' : 'animate-pulse_glow_red'
  const borderColor  = isBull ? 'border-green-500/40' : 'border-red-500/40'
  const bgGrad       = isBull ? 'from-green-500/8 to-transparent' : 'from-red-500/8 to-transparent'
  const confidence   = alert.confidence ?? 0
  const confPct      = Math.round(confidence * 100)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.96, y: -8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: 8 }}
      className={`relative rounded-2xl border p-4 overflow-hidden ${
        darkMode ? `bg-gradient-to-br ${bgGrad}` : 'bg-white shadow-md'
      } ${borderColor} ${alert.active ? glowClass : 'opacity-60'}`}
    >
      {/* Live dot */}
      {alert.active && (
        <span className="absolute top-3 right-3 w-2 h-2 rounded-full"
          style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
      )}

      {/* Symbol + direction + setup type */}
      <div className="flex items-start gap-2 mb-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
          style={{ background: `${color}20` }}>
          {isBull ? <TrendingUp size={15} style={{ color }} /> : <TrendingDown size={15} style={{ color }} />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{alert.symbol}</span>
            <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full"
              style={{ color, background: `${color}18` }}>
              {isBull ? '🚀 Bullish' : '🔻 Bearish'}
            </span>
          </div>
          {alert.setupType && (
            <div className="flex items-center gap-1 mt-0.5">
              <Layers size={9} className={darkMode ? 'text-slate-500' : 'text-slate-400'} />
              <span className={`text-[10px] truncate ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {alert.setupType}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Entry / Move / Invalidation */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        {[
          { label: 'Entry Zone',   value: alert.entryZone },
          { label: 'Exp. Move',    value: `+${alert.expectedMove} pts` },
          { label: 'Invalidation', value: alert.invalidation },
        ].map(({ label, value }) => (
          <div key={label} className={`rounded-xl p-2 text-center ${darkMode ? 'bg-white/4' : 'bg-gray-50'}`}>
            <p className={`text-[9px] uppercase tracking-wider mb-0.5 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>{label}</p>
            <p className={`text-[11px] font-bold leading-tight ${darkMode ? 'text-slate-200' : 'text-gray-700'}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Trade idea */}
      <div className="rounded-xl px-3 py-2 mb-3 flex items-center justify-between"
        style={{ background: `${color}12`, border: `1px solid ${color}25` }}>
        <span className={`text-[10px] uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Trade Idea</span>
        <span className="text-xs font-bold" style={{ color }}>{alert.tradeIdea}</span>
      </div>

      {/* Confirmations */}
      <div className="space-y-1 mb-3">
        {alert.confirmations.map((c, i) => (
          <div key={i} className="flex items-center gap-2">
            {c.done
              ? <CheckCircle size={11} className="text-green-400 flex-shrink-0" />
              : <Circle      size={11} className={`flex-shrink-0 ${darkMode ? 'text-slate-600' : 'text-gray-300'}`} />}
            <span className={`text-[10px] ${
              c.done
                ? darkMode ? 'text-slate-300' : 'text-gray-700'
                : darkMode ? 'text-slate-600' : 'text-gray-400'
            }`}>{c.label}</span>
          </div>
        ))}
      </div>

      {/* Confidence bar + strength dots + time */}
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <div className="flex justify-between text-[9px] mb-1">
            <span className={darkMode ? 'text-slate-500' : 'text-slate-400'}>Confidence</span>
            <span style={{ color }}>{confPct}%</span>
          </div>
          <div className={`h-1.5 rounded-full ${darkMode ? 'bg-white/8' : 'bg-gray-100'}`}>
            <motion.div className="h-1.5 rounded-full"
              style={{ background: color }}
              initial={{ width: 0 }}
              animate={{ width: `${confPct}%` }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            />
          </div>
        </div>

        <div style={{ color }} className="flex-shrink-0">
          <StrengthDots confidence={confidence} />
        </div>

        <div className={`flex items-center gap-1 text-[10px] flex-shrink-0 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
          <Clock size={10} />
          {timeAgo(alert.timestamp)}
        </div>
      </div>
    </motion.div>
  )
}
