/**
 * Pure analytics: computes performance stats from a trade log array.
 * No side effects — safe to call from any context.
 */

const COMPLETED = t => t.outcome === 'WIN' || t.outcome === 'LOSS' || t.outcome === 'BREAKEVEN'

export function getWinRateBySetup(trades) {
  const bySetup = {}
  for (const t of trades.filter(COMPLETED)) {
    if (!bySetup[t.setupType]) bySetup[t.setupType] = { wins: 0, losses: 0, total: 0 }
    bySetup[t.setupType].total++
    if (t.outcome === 'WIN')  bySetup[t.setupType].wins++
    if (t.outcome === 'LOSS') bySetup[t.setupType].losses++
  }
  const result = {}
  for (const [type, s] of Object.entries(bySetup)) {
    result[type] = { winRate: s.total > 0 ? s.wins / s.total : 0, wins: s.wins, losses: s.losses, total: s.total }
  }
  return result
}

export function getWinRateBySignals(trades) {
  const byCombo = {}
  for (const t of trades.filter(COMPLETED)) {
    const key = [...(t.signals ?? [])].sort().join('+')
    if (!byCombo[key]) byCombo[key] = { wins: 0, total: 0, signals: t.signals }
    byCombo[key].total++
    if (t.outcome === 'WIN') byCombo[key].wins++
  }
  return Object.entries(byCombo)
    .map(([combo, s]) => ({ combo, signals: s.signals, winRate: s.total > 0 ? s.wins / s.total : 0, total: s.total }))
    .sort((a, b) => b.winRate - a.winRate)
}

export function getWinRateByTime(trades) {
  const slots = { morning: { wins: 0, total: 0 }, midday: { wins: 0, total: 0 }, closing: { wins: 0, total: 0 } }
  for (const t of trades.filter(COMPLETED)) {
    const tod = t.context?.timeOfDay
    if (tod && slots[tod]) {
      slots[tod].total++
      if (t.outcome === 'WIN') slots[tod].wins++
    }
  }
  const result = {}
  for (const [time, s] of Object.entries(slots)) {
    result[time] = { winRate: s.total > 0 ? s.wins / s.total : null, total: s.total }
  }
  return result
}

export function getContextStats(trades) {
  const done = trades.filter(COMPLETED)
  const wr = arr => arr.length > 0 ? arr.filter(t => t.outcome === 'WIN').length / arr.length : null
  return {
    nearResistance: { winRate: wr(done.filter(t => t.context?.nearResistance)),  total: done.filter(t => t.context?.nearResistance).length },
    nearSupport:    { winRate: wr(done.filter(t => t.context?.nearSupport)),     total: done.filter(t => t.context?.nearSupport).length },
    trending:       { winRate: wr(done.filter(t => t.context?.marketTrend === 'trending')), total: done.filter(t => t.context?.marketTrend === 'trending').length },
    ranging:        { winRate: wr(done.filter(t => t.context?.marketTrend === 'range')),    total: done.filter(t => t.context?.marketTrend === 'range').length },
  }
}

export function computeAllStats(trades) {
  const done = trades.filter(COMPLETED)
  const wins = done.filter(t => t.outcome === 'WIN').length
  return {
    bySetup:        getWinRateBySetup(trades),
    bySignals:      getWinRateBySignals(trades),
    byTime:         getWinRateByTime(trades),
    context:        getContextStats(trades),
    total:          done.length,
    overallWinRate: done.length > 0 ? wins / done.length : null,
    totalPnl:       trades.reduce((s, t) => s + (t.pnl || 0), 0),
  }
}
