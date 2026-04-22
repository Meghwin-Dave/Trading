/**
 * Adaptive trading intelligence layer.
 * Wraps the performance engine with: storage, confidence adjustment, trade filtering, and demo seeding.
 */

import { computeAllStats } from './performanceEngine'

const STORAGE_KEY = 'momentum_edge_trades_v1'

// ── Storage ───────────────────────────────────────────────────────────────────

export function loadTradeLog() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') }
  catch { return [] }
}

export function saveTradeLog(trades) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(trades))
}

export function addTrade(trade) {
  const trades = loadTradeLog()
  const idx = trades.findIndex(t => t.id === trade.id)
  if (idx >= 0) trades[idx] = { ...trades[idx], ...trade }
  else trades.push(trade)
  saveTradeLog(trades)
  return trades
}

export function updateTradeOutcome(id, outcome, pnl = 0) {
  const trades = loadTradeLog()
  const idx = trades.findIndex(t => t.id === id)
  if (idx >= 0) { trades[idx] = { ...trades[idx], outcome, pnl }; saveTradeLog(trades) }
  return loadTradeLog()
}

// ── Helpers ───────────────────────────────────────────────────────────────────

export function getTimeOfDay() {
  const ist = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
  const h = ist.getHours()
  if (h < 11) return 'morning'
  if (h < 14) return 'midday'
  return 'closing'
}

export function normalizeSetupType(signals = []) {
  if (signals.includes('liquidity')) return 'LIQUIDITY_SWEEP'
  if (signals.includes('structure') && signals.includes('volume')) return 'BREAKOUT'
  return 'VWAP_RECLAIM'
}

// ── Build trade entry from setup + scan context ───────────────────────────────

export function buildTradeEntry(setup, scanResult = {}) {
  const price = setup.tradePlan?.entry ?? 0
  const nearResistance = scanResult.pdh && price > 0 ? Math.abs(price - scanResult.pdh) / price < 0.003 : false
  const nearSupport    = scanResult.pdl && price > 0 ? Math.abs(price - scanResult.pdl) / price < 0.003 : false
  const marketTrend    = scanResult.marketState === 'Trending' ? 'trending' : 'range'
  return {
    id:        setup.id,
    timestamp: setup.timestamp || new Date().toISOString(),
    symbol:    setup.symbol,
    setupType: normalizeSetupType(setup.signals),
    direction: setup.direction,
    signals:   setup.signals || [],
    confidence: setup.confidence,
    entry:     price,
    stopLoss:  setup.tradePlan?.stopLoss ?? 0,
    target:    setup.tradePlan?.target2  ?? 0,
    outcome:   'PENDING',
    pnl:       0,
    context: { nearResistance, nearSupport, marketTrend, timeOfDay: getTimeOfDay() },
  }
}

// ── Stats cache (in-memory) ───────────────────────────────────────────────────

let _cache = { stats: null, key: '' }

export function getStats(trades) {
  const key = trades.length + '_' + (trades[trades.length - 1]?.id ?? 'empty')
  if (_cache.key !== key) _cache = { stats: computeAllStats(trades), key }
  return _cache.stats
}

export function bustStatsCache() {
  _cache = { stats: null, key: '' }
}

export function updatePerformance(trade) {
  const trades = addTrade(trade)
  bustStatsCache()
  return trades
}

// ── Adaptive Confidence ───────────────────────────────────────────────────────

export function adjustConfidence(setup, stats) {
  if (!stats || stats.total < 5) {
    return { adjustedConfidence: setup.confidence, delta: 0, reasons: [] }
  }

  let delta = 0
  const reasons = []
  const setupType = normalizeSetupType(setup.signals)

  const setupStat = stats.bySetup[setupType]
  if (setupStat && setupStat.total >= 3) {
    if (setupStat.winRate > 0.65) {
      delta += 0.10
      reasons.push(`+10% · ${setupType.replace('_', ' ')} wins ${Math.round(setupStat.winRate * 100)}%`)
    } else if (setupStat.winRate < 0.45) {
      delta -= 0.15
      reasons.push(`-15% · ${setupType.replace('_', ' ')} weak at ${Math.round(setupStat.winRate * 100)}% WR`)
    }
  }

  const signalKey = [...(setup.signals ?? [])].sort().join('+')
  const comboStat = stats.bySignals?.find(s => s.combo === signalKey)
  if (comboStat && comboStat.total >= 3 && comboStat.winRate > 0.65) {
    delta += 0.05
    reasons.push(`+5% · Signal combo strong (${Math.round(comboStat.winRate * 100)}%)`)
  }

  if (getTimeOfDay() === 'midday') {
    delta -= 0.05
    reasons.push('-5% · Midday (choppier conditions)')
  }

  const ctxNR = stats.context?.nearResistance
  if (setup._nearResistance && ctxNR && ctxNR.total >= 3 && ctxNR.winRate < 0.45) {
    delta -= 0.10
    reasons.push(`-10% · Near resistance (${Math.round(ctxNR.winRate * 100)}% WR historically)`)
  }

  return {
    adjustedConfidence: Math.max(0, Math.min(1, setup.confidence + delta)),
    delta,
    reasons,
  }
}

// ── Trade Filter ──────────────────────────────────────────────────────────────

export function shouldRejectTrade(setup, stats, recentTrades = []) {
  const reasons = []
  const { adjustedConfidence } = adjustConfidence(setup, stats)

  if (adjustedConfidence < 0.60) {
    reasons.push(`Adj. confidence ${Math.round(adjustedConfidence * 100)}% < 60%`)
  }

  if (stats && stats.total >= 5) {
    const setupType = normalizeSetupType(setup.signals)
    const s = stats.bySetup[setupType]
    if (s && s.total >= 5 && s.winRate < 0.40) {
      reasons.push(`${setupType.replace('_', ' ')} WR ${Math.round(s.winRate * 100)}% < 40%`)
    }
  }

  if (stats && setup._nearResistance) {
    const ctxStat = stats.context?.nearResistance
    if (ctxStat && ctxStat.total >= 5 && ctxStat.winRate < 0.35) {
      reasons.push(`Near resistance: only ${Math.round(ctxStat.winRate * 100)}% WR`)
    }
  }

  const last5 = recentTrades.filter(t => t.outcome !== 'PENDING').slice(-5)
  if (last5.length >= 3 && last5.filter(t => t.outcome === 'LOSS').length >= 3) {
    reasons.push(`${last5.filter(t => t.outcome === 'LOSS').length} losses in last ${last5.length} trades`)
  }

  return { reject: reasons.length > 0, reasons }
}

// ── Demo seed data ────────────────────────────────────────────────────────────

export function seedDemoTrades() {
  const existing = loadTradeLog()
  if (existing.length >= 10) return existing

  const now = Date.now()
  const pool = {
    LIQUIDITY_SWEEP: ['liquidity', 'fvg', 'vwap', 'volume'],
    BREAKOUT:        ['structure', 'volume', 'ema'],
    VWAP_RECLAIM:    ['vwap', 'ema', 'volume'],
  }
  const symbols   = ['NIFTY', 'BANKNIFTY', 'FINNIFTY']
  const setupKeys = Object.keys(pool)
  const outcomes  = ['WIN', 'WIN', 'WIN', 'LOSS', 'WIN', 'LOSS', 'WIN', 'WIN', 'LOSS', 'WIN',
                     'WIN', 'LOSS', 'WIN', 'WIN', 'WIN', 'LOSS', 'LOSS', 'WIN', 'WIN', 'WIN']
  const times     = ['morning', 'midday', 'closing']

  const trades = Array.from({ length: 20 }, (_, i) => {
    const st  = setupKeys[i % setupKeys.length]
    const out = outcomes[i % outcomes.length]
    return {
      id:        `demo_${i}_${now}`,
      timestamp: new Date(now - (20 - i) * 48 * 60 * 1000).toISOString(),
      symbol:    symbols[i % symbols.length],
      setupType: st,
      direction: i % 2 === 0 ? 'bullish' : 'bearish',
      signals:   pool[st],
      confidence: +(0.62 + Math.random() * 0.20).toFixed(2),
      entry: 0, stopLoss: 0, target: 0,
      outcome: out,
      pnl: out === 'WIN'  ? Math.round(400 + Math.random() * 1400) :
           out === 'LOSS' ? -Math.round(200 + Math.random() * 800) : 0,
      context: {
        nearResistance: i % 5 === 0,
        nearSupport:    i % 7 === 0,
        marketTrend:    i % 3 === 0 ? 'range' : 'trending',
        timeOfDay:      times[i % times.length],
      },
    }
  })

  saveTradeLog(trades)
  return trades
}
