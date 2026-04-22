import { motion, AnimatePresence } from 'framer-motion'
import {
  Flame, TrendingUp, TrendingDown, Target, ShieldAlert,
  CheckCircle, Circle, Clock, Layers, Activity, Link2, Link2Off,
  AlertTriangle, ChevronUp, ChevronDown,
} from 'lucide-react'

function timeAgo(iso) {
  const diff = Math.floor((Date.now() - new Date(iso)) / 60000)
  if (diff < 1) return 'Just now'
  if (diff === 1) return '1 min ago'
  return `${diff} min ago`
}

function ConfidenceBand({ confPct, adjustedPct, delta, reasons, color }) {
  const band      = adjustedPct >= 80 ? 'STRONG TREND DAY' : 'TRADABLE SETUP'
  const bandColor = adjustedPct >= 80 ? '#00d084' : '#f59e0b'
  const hasDelta  = delta !== 0 && delta !== undefined
  const deltaColor = delta > 0 ? '#00d084' : '#ff4d6d'
  const DeltaIcon  = delta > 0 ? ChevronUp : ChevronDown
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center">
        <span className="text-[10px] text-slate-500 uppercase tracking-wider">Confidence</span>
        <div className="flex items-center gap-2">
          {hasDelta && (
            <span className="flex items-center gap-0.5 text-[10px] font-bold"
              style={{ color: deltaColor }}>
              <DeltaIcon size={10} />
              {delta > 0 ? '+' : ''}{Math.round(delta * 100)}%
            </span>
          )}
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
            style={{ color: bandColor, background: `${bandColor}18`, border: `1px solid ${bandColor}30` }}>
            {band}
          </span>
          <span className="text-sm font-black tabular-nums" style={{ color }}>{adjustedPct}%</span>
        </div>
      </div>
      <div className="h-2 rounded-full bg-white/6 overflow-hidden">
        <motion.div
          className="h-2 rounded-full"
          style={{ background: `linear-gradient(90deg, ${color}88, ${color})` }}
          initial={{ width: 0 }}
          animate={{ width: `${adjustedPct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
      {reasons && reasons.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-0.5">
          {reasons.map((r, i) => (
            <span key={i} className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/5 text-slate-500">
              {r}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

function ScoreBar({ score, color }) {
  return (
    <div className="flex items-center gap-1">
      {[1,2,3,4,5,6,7,8].map(i => (
        <span key={i} className={`flex-1 h-1.5 rounded-full transition-all duration-300 ${
          i <= score ? 'opacity-100' : 'opacity-15'
        }`} style={{ background: i <= score ? color : '#64748b' }} />
      ))}
      <span className="text-[10px] font-bold ml-1 tabular-nums" style={{ color }}>
        {score}/8
      </span>
    </div>
  )
}

function StatBox({ label, value, sub, color, darkMode }) {
  return (
    <div className={`rounded-xl p-3 text-center flex-1 ${darkMode ? 'bg-white/4' : 'bg-gray-50'}`}>
      <p className={`text-[9px] uppercase tracking-wider mb-1 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
        {label}
      </p>
      <p className="text-sm font-black tabular-nums leading-tight" style={{ color: color ?? undefined }}>
        {value}
      </p>
      {sub && (
        <p className={`text-[9px] mt-0.5 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>{sub}</p>
      )}
    </div>
  )
}

function EmptyState({ darkMode, alertsEnabled }) {
  return (
    <motion.div
      key="empty"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={`rounded-2xl border border-dashed p-10 text-center ${
        darkMode ? 'border-white/10 bg-white/2' : 'border-gray-200 bg-gray-50'
      }`}
    >
      <Flame size={32} className={`mx-auto mb-3 ${darkMode ? 'text-slate-700' : 'text-gray-300'}`} />
      <p className={`text-sm font-semibold mb-1 ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
        {alertsEnabled ? 'No qualifying setup right now' : 'Alerts are disabled'}
      </p>
      <p className={`text-xs ${darkMode ? 'text-slate-600' : 'text-slate-400'}`}>
        {alertsEnabled
          ? 'Engine is scanning · Waiting for 60%+ confidence setup'
          : 'Turn alerts ON in Controls to see trade signals'}
      </p>
    </motion.div>
  )
}

export default function BestTradeCard({ bestSetup, aligned, darkMode, alertsEnabled }) {
  const isBull        = bestSetup?.direction === 'bullish'
  const color         = isBull ? '#00d084' : '#ff4d6d'
  const glowClass     = isBull ? 'animate-pulse_glow_green' : 'animate-pulse_glow_red'
  const rawConfPct    = bestSetup ? Math.round(bestSetup.confidence * 100) : 0
  const adjConfPct    = bestSetup ? Math.round((bestSetup.adjustedConfidence ?? bestSetup.confidence) * 100) : 0
  const confDelta     = bestSetup?.confidenceDelta ?? 0
  const confReasons   = bestSetup?.confidenceReasons ?? []
  const isRejected    = bestSetup?.rejected ?? false
  const rejectReasons = bestSetup?.rejectReasons ?? []
  const { tradePlan } = bestSetup ?? {}

  return (
    <section>
      {/* Section header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-orange-500 to-rose-600 flex items-center justify-center">
            <Flame size={12} className="text-white" />
          </div>
          <h2 className={`text-xs font-semibold uppercase tracking-widest ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
            Best Trade Right Now
          </h2>
          {bestSetup && alertsEnabled && (
            <motion.span
              animate={{ scale: [1, 1.12, 1] }}
              transition={{ repeat: Infinity, duration: 1.8 }}
              className="px-1.5 py-0.5 text-[10px] font-bold rounded-full"
              style={{ color, background: `${color}18`, border: `1px solid ${color}30` }}
            >
              LIVE
            </motion.span>
          )}
        </div>

        {/* Alignment + Avoid indicators */}
        <div className="flex items-center gap-2">
          {bestSetup && isRejected && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-xl text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/20">
              <AlertTriangle size={10} />
              AVOID
            </div>
          )}
          {bestSetup && (
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-semibold ${
              aligned
                ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
            }`}>
              {aligned ? <Link2 size={11} /> : <Link2Off size={11} />}
              {aligned ? 'Markets Aligned' : 'Check Alignment'}
            </div>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!bestSetup || !alertsEnabled ? (
          <EmptyState key="empty" darkMode={darkMode} alertsEnabled={alertsEnabled} />
        ) : (
          <motion.div
            key={`${bestSetup.symbol}-${bestSetup.direction}`}
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.35 }}
            className={`relative rounded-2xl border p-5 overflow-hidden ${
              darkMode
                ? `bg-gradient-to-br ${isBull ? 'from-green-500/6' : 'from-red-500/6'} to-transparent`
                : 'bg-white shadow-lg'
            } ${isBull ? 'border-green-500/35' : 'border-red-500/35'} ${glowClass}`}
          >
            {/* Live pulse dot */}
            <span
              className="absolute top-4 right-4 w-2.5 h-2.5 rounded-full"
              style={{ background: color, boxShadow: `0 0 8px ${color}` }}
            />

            {/* ── Symbol + Direction ─────────────────────────────────────── */}
            <div className="flex items-start gap-3 mb-4">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: `${color}18` }}
              >
                {isBull
                  ? <TrendingUp size={20} style={{ color }} />
                  : <TrendingDown size={20} style={{ color }} />}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-lg font-black tracking-tight ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    {bestSetup.symbol}
                  </span>
                  <span
                    className="text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-full"
                    style={{ color, background: `${color}18`, border: `1px solid ${color}30` }}
                  >
                    {isBull ? '🚀 Bullish' : '🔻 Bearish'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <Layers size={10} className="text-slate-500" />
                  <span className={`text-[11px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    {bestSetup.setupType}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <Activity size={10} className="text-slate-500" />
                  <span className={`text-[10px] ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                    Score
                  </span>
                  <div className="flex-1 ml-1">
                    <ScoreBar score={bestSetup.score} color={color} />
                  </div>
                </div>
              </div>
            </div>

            {/* ── Trade Plan Grid ────────────────────────────────────────── */}
            <div className="flex gap-2 mb-4">
              <StatBox
                label="Entry Zone"
                value={bestSetup.entryZone}
                sub={bestSetup.entryContext}
                darkMode={darkMode}
              />
              <StatBox
                label="Stop Loss"
                value={`${tradePlan.slPoints} pts`}
                sub={isBull ? 'below entry' : 'above entry'}
                color="#ff4d6d"
                darkMode={darkMode}
              />
              <StatBox
                label="Target 1"
                value={`${tradePlan.t1Points} pts`}
                color="#f59e0b"
                darkMode={darkMode}
              />
              <StatBox
                label="Target 2"
                value={`${tradePlan.t2Points} pts`}
                color={color}
                darkMode={darkMode}
              />
            </div>

            {/* ── Confidence bar ─────────────────────────────────────────── */}
            <div className="mb-4">
              <ConfidenceBand
                confPct={rawConfPct}
                adjustedPct={adjConfPct}
                delta={confDelta}
                reasons={confReasons}
                color={color}
              />
            </div>

            {/* ── Avoid reasons (if rejected) ────────────────────────────── */}
            {isRejected && rejectReasons.length > 0 && (
              <div className="mb-4 rounded-xl p-3 bg-red-500/8 border border-red-500/20">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <AlertTriangle size={10} className="text-red-400" />
                  <span className="text-[10px] font-semibold text-red-400 uppercase tracking-wider">Filter Triggered</span>
                </div>
                {rejectReasons.map((r, i) => (
                  <p key={i} className="text-[10px] text-red-300/70">{r}</p>
                ))}
              </div>
            )}

            {/* ── Signal checklist ───────────────────────────────────────── */}
            <div className="grid grid-cols-2 gap-1 mb-4">
              {bestSetup.confirmations.map((c, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  {c.done
                    ? <CheckCircle size={11} className="text-green-400 flex-shrink-0" />
                    : <Circle size={11} className={`flex-shrink-0 ${darkMode ? 'text-slate-700' : 'text-gray-300'}`} />}
                  <span className={`text-[10px] truncate ${
                    c.done
                      ? darkMode ? 'text-slate-300' : 'text-gray-700'
                      : darkMode ? 'text-slate-600' : 'text-gray-400'
                  }`}>{c.label}</span>
                </div>
              ))}
            </div>

            {/* ── Option trade + timestamp ───────────────────────────────── */}
            <div className="flex items-center gap-3">
              <div
                className="flex-1 rounded-xl px-4 py-2.5 flex items-center justify-between"
                style={{ background: `${color}12`, border: `1px solid ${color}25` }}
              >
                <div className="flex items-center gap-1.5">
                  <Target size={13} style={{ color }} />
                  <span className={`text-[10px] uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    Trade
                  </span>
                </div>
                <span className="text-sm font-black" style={{ color }}>
                  {bestSetup.tradeIdea}
                </span>
              </div>

              <div className={`flex items-center gap-1 text-[10px] flex-shrink-0 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                <Clock size={10} />
                {timeAgo(bestSetup.timestamp)}
              </div>
            </div>

            {/* Invalidation level */}
            <div className={`mt-3 flex items-center gap-1.5 text-[10px] ${darkMode ? 'text-slate-600' : 'text-slate-400'}`}>
              <ShieldAlert size={10} />
              <span>Invalidation below <span className="font-semibold tabular-nums text-red-400">{bestSetup.invalidation}</span></span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
