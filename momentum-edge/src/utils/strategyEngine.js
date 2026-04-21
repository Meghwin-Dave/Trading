/**
 * Strategy detection engine.
 *
 * Detects: Liquidity Sweeps · VWAP · FVG · EMA (20/50) · Volume Spikes · Market Structure
 * Combines signals into high-probability setups, ranked by weighted score.
 *
 * All functions are pure — no side effects, easy to unit-test.
 */

import { calculateEMA, calculateVWAP, calculateATR, aggregateCandles } from './indicators'

// ── Individual detectors ─────────────────────────────────────────────────────

/**
 * ICT-style liquidity sweep:
 * Bullish  — last candle's low pierces below 10-bar low but CLOSES back above it (stop-hunt rejection).
 * Bearish  — last candle's high pierces above 10-bar high but CLOSES back below it.
 */
export function detectLiquiditySweep(candles) {
  if (candles.length < 12) return { sweepHigh: false, sweepLow: false, type: null, level: null }

  const last     = candles[candles.length - 1]
  const lookback = candles.slice(-11, -1)
  const prevHigh = Math.max(...lookback.map(c => c.high))
  const prevLow  = Math.min(...lookback.map(c => c.low))

  const sweepLow  = last.low  < prevLow  && last.close > prevLow
  const sweepHigh = last.high > prevHigh && last.close < prevHigh

  return {
    sweepHigh,
    sweepLow,
    type:  sweepLow ? 'bullish' : sweepHigh ? 'bearish' : null,
    level: sweepLow ? prevLow   : sweepHigh ? prevHigh  : null,
  }
}

/**
 * 3-candle Fair Value Gap (imbalance zone):
 * Bullish FVG — gap between C1 high and C3 low.
 * Bearish FVG — gap between C3 high and C1 low.
 */
export function detectFVG(candles) {
  if (candles.length < 3) return null
  const c1 = candles[candles.length - 3]
  const c3 = candles[candles.length - 1]

  if (c3.low  > c1.high) return { type: 'bullish', high: c3.low,  low: c1.high, midpoint: (c3.low  + c1.high) / 2 }
  if (c3.high < c1.low)  return { type: 'bearish', high: c1.low,  low: c3.high, midpoint: (c1.low  + c3.high) / 2 }
  return null
}

/** Volume spike: last candle > 1.5× 10-bar average */
export function isVolumeSpike(candles) {
  if (candles.length < 11) return false
  const vols = candles.slice(-11)
  const avg  = vols.slice(0, 10).reduce((s, c) => s + c.volume, 0) / 10
  return vols[10].volume > avg * 1.5
}

/**
 * Market structure via swing highs/lows (pivot-based, 2-bar lookback).
 * Returns: { label: 'HH/HL' | 'LH/LL' | 'Mixed', bias: 'bullish' | 'bearish' | 'neutral' }
 */
export function detectMarketStructure(candles) {
  if (candles.length < 20) return { label: 'Mixed', bias: 'neutral' }

  const s          = candles.slice(-20)
  const swingHighs = []
  const swingLows  = []

  for (let i = 2; i < s.length - 2; i++) {
    if (s[i].high > s[i-1].high && s[i].high > s[i-2].high &&
        s[i].high > s[i+1].high && s[i].high > s[i+2].high) swingHighs.push(s[i].high)

    if (s[i].low  < s[i-1].low  && s[i].low  < s[i-2].low  &&
        s[i].low  < s[i+1].low  && s[i].low  < s[i+2].low)  swingLows.push(s[i].low)
  }

  if (swingHighs.length < 2 || swingLows.length < 2) return { label: 'Mixed', bias: 'neutral' }

  const [h0, h1] = swingHighs.slice(-2)
  const [l0, l1] = swingLows.slice(-2)

  if (h1 > h0 && l1 > l0) return { label: 'HH/HL', bias: 'bullish' }
  if (h1 < h0 && l1 < l0) return { label: 'LH/LL', bias: 'bearish' }
  return { label: 'Mixed', bias: 'neutral' }
}

/**
 * Market state:
 * Reversal  — sweep + FVG pointing the same direction.
 * Trending  — clear HH/HL or LH/LL structure.
 * Range     — neither.
 */
export function getMarketState(structure, sweep, fvg) {
  if (sweep.type && fvg && sweep.type === fvg.type) return 'Reversal'
  if (structure.label !== 'Mixed')                  return 'Trending'
  return 'Range'
}

// ── Weighted setup scorer (max 8) ─────────────────────────────────────────────

/**
 * Weighted score for ranking setups (max 8).
 *
 * Supports:
 * - `scoreSetup({ signals: string[] })`
 * - `scoreSetup(string[])`
 * - `scoreSetup({ sweep,fvg,vwap,ema,volume,structure })`
 */
export function scoreSetup(setupOrSignals) {
  const asArray = Array.isArray(setupOrSignals)
    ? setupOrSignals
    : Array.isArray(setupOrSignals?.signals)
      ? setupOrSignals.signals
      : null

  // Requested scoring: liquidity + fvg (2), then vwap/ema/volume/structure (1)
  if (asArray) {
    let score = 0
    if (asArray.includes('liquidity')) score += 2
    if (asArray.includes('fvg'))       score += 2
    if (asArray.includes('vwap'))      score += 1
    if (asArray.includes('ema'))       score += 1
    if (asArray.includes('volume'))    score += 1
    if (asArray.includes('structure')) score += 1
    return score
  }

  // Back-compat: boolean map (old internal usage)
  const signals = setupOrSignals ?? {}
  let s = 0
  if (signals.sweep)     s += 2
  if (signals.fvg)       s += 2
  if (signals.vwap)      s += 1
  if (signals.ema)       s += 1
  if (signals.volume)    s += 1
  if (signals.structure) s += 1
  return s
}

// ── Trade plan generator ──────────────────────────────────────────────────────

export function generateTradePlan(direction, price, atr) {
  const isBull = direction === 'bullish'
  const slPts  = Math.round(atr * 0.3)
  const t1Pts  = Math.round(atr)
  const t2Pts  = Math.round(atr * 2)
  return {
    entry:     price,
    stopLoss:  isBull ? +(price - atr * 0.3).toFixed(2) : +(price + atr * 0.3).toFixed(2),
    slPoints:  slPts,
    target1:   isBull ? +(price + atr).toFixed(2)       : +(price - atr).toFixed(2),
    target2:   isBull ? +(price + atr * 2).toFixed(2)   : +(price - atr * 2).toFixed(2),
    t1Points:  t1Pts,
    t2Points:  t2Pts,
  }
}

// ── Market alignment check ────────────────────────────────────────────────────

/**
 * Returns true when NIFTY and BANKNIFTY setups point in the same direction.
 * dataMap is the full marketData object { NIFTY: { setup, ... }, BANKNIFTY: {...} }
 */
export function isAligned(dataMap) {
  const n = dataMap['NIFTY']
  const b = dataMap['BANKNIFTY']
  if (!n || !b) return false
  if (!n.direction || !b.direction) return false
  if (n.direction === 'neutral' || b.direction === 'neutral') return false
  return n.direction === b.direction
}

// ── Best setup selector ───────────────────────────────────────────────────────

/**
 * Given setups from all symbols, returns the single highest-quality trade:
 * 1. Filter: confidence ≥ 0.60
 * 2. Sort: by weighted score descending
 */
export function getBestSetup(allSetups) {
  return allSetups
    .filter(s => s.confidence >= 0.6)
    .sort((a, b) => b.score - a.score)[0] || null
}

// ── Option suggestion ────────────────────────────────────────────────────────

const STRIKE_INTERVAL = { NIFTY: 50, BANKNIFTY: 100, FINNIFTY: 50 }

export function getOptionSuggestion(symbol, direction, price) {
  const iv  = STRIKE_INTERVAL[symbol] ?? 50
  const atm = Math.round(price / iv) * iv
  return direction === 'bullish'
    ? `Buy ${atm + iv} CE`
    : `Buy ${atm - iv} PE`
}

// ── Analysis summary for a candle series (used by AnalysisPanel) ─────────────

export function getAnalysisSummary(candles) {
  if (!candles || candles.length < 5) {
    return { vwap: 'N/A', ema: 'N/A', structure: 'N/A', volume: 'N/A', oi: 'Neutral' }
  }
  const closes    = candles.map(c => c.close)
  const price     = closes[closes.length - 1]
  const vwap      = calculateVWAP(candles)
  const ema20arr  = calculateEMA(closes, Math.min(20, closes.length))
  const ema50arr  = calculateEMA(closes, Math.min(50, closes.length))
  const ema20     = ema20arr[ema20arr.length - 1]
  const ema50     = ema50arr[ema50arr.length - 1]
  const structure = detectMarketStructure(candles)
  const volSpike  = isVolumeSpike(candles)

  const emaLabel =
    ema20 > ema50 ? 'Bullish' :
    ema20 < ema50 ? 'Bearish' : 'Neutral'

  const oiHint =
    structure.bias === 'bullish' ? '↑ CE buildup' :
    structure.bias === 'bearish' ? '↑ PE buildup' : 'Neutral'

  return {
    vwap:      price > vwap ? 'Above' : 'Below',
    ema:       emaLabel,
    structure: structure.label,
    volume:    volSpike ? 'Spike' : 'Normal',
    oi:        oiHint,
  }
}

// ── Full symbol scan ──────────────────────────────────────────────────────────

/**
 * Scan one symbol across a 5m candle buffer.
 * Returns enriched market data + a Setup object (or null if no signal qualifies).
 */
export function scanSymbol(symbol, candles, prevClose) {
  if (candles.length < 20) return null

  // ── Indicators ──────────────────────────────────────────────────────────
  const closes   = candles.map(c => c.close)
  const price    = closes[closes.length - 1]
  const vwap     = calculateVWAP(candles)
  const atr      = calculateATR(candles)
  const ema20arr = calculateEMA(closes, 20)
  const ema50arr = calculateEMA(closes, 50)
  const ema20    = ema20arr[ema20arr.length - 1]
  const ema50    = ema50arr[ema50arr.length - 1]

  // ── Pattern detectors ────────────────────────────────────────────────────
  const sweep     = detectLiquiditySweep(candles)
  const fvg       = detectFVG(candles)
  const volSpike  = isVolumeSpike(candles)
  const structure = detectMarketStructure(candles)

  // ── Derived labels ────────────────────────────────────────────────────────
  const vwapStatus  = price > vwap ? 'Above' : 'Below'
  const emaAlign    =
    ema20 > ema50 ? 'bullish' :
    ema20 < ema50 ? 'bearish' : 'neutral'
  const marketState = getMarketState(structure, sweep, fvg)
  const change      = prevClose > 0 ? +((price - prevClose) / prevClose * 100).toFixed(2) : 0
  const trend       = change > 0.3 ? 'Bullish' : change < -0.3 ? 'Bearish' : 'Neutral'

  // ── Market direction bias (used for alignment filter) ────────────────────
  const direction =
    structure.bias !== 'neutral' ? structure.bias :
    emaAlign !== 'neutral'       ? emaAlign :
    trend === 'Bullish'          ? 'bullish' :
    trend === 'Bearish'          ? 'bearish' : 'neutral'

  // ── Key levels ────────────────────────────────────────────────────────────
  const pdh = +Math.max(...candles.map(c => c.high)).toFixed(2)
  const pdl = +Math.min(...candles.map(c => c.low)).toFixed(2)

  // ── No-trade zone: VWAP chop (price within 0.3×ATR of VWAP) ─────────────
  const isVWAPChop = Math.abs(price - vwap) < atr * 0.3

  // ── No-trade zone: "Value area" heuristic (volume-weighted mean ± stdev) ─
  // Approximates VAH/VAL without a full session volume profile.
  const slice = candles.slice(-30)
  const totalVol = slice.reduce((s, c) => s + (c.volume ?? 0), 0) || 1
  const vwMean = slice.reduce((s, c) => {
    const tp = (c.high + c.low + c.close) / 3
    return s + tp * (c.volume ?? 0)
  }, 0) / totalVol
  const vwVar = slice.reduce((s, c) => {
    const tp = (c.high + c.low + c.close) / 3
    const d  = tp - vwMean
    return s + d * d * (c.volume ?? 0)
  }, 0) / totalVol
  const vwStd = Math.sqrt(vwVar)
  const val   = +(vwMean - vwStd).toFixed(2)
  const vah   = +(vwMean + vwStd).toFixed(2)
  const inValueArea = price >= val && price <= vah

  // ── Multi-TF analysis data ────────────────────────────────────────────────
  const candles15m = aggregateCandles(candles, 3)
  const candles1h  = aggregateCandles(candles, 12)

  const multiTF = {
    '5m':  getAnalysisSummary(candles),
    '15m': getAnalysisSummary(candles15m),
    '1D':  getAnalysisSummary(candles1h),
  }

  // ── Signal maps ───────────────────────────────────────────────────────────
  const bullish = {
    sweep:     sweep.sweepLow,
    fvg:       fvg?.type === 'bullish',
    vwap:      vwapStatus === 'Above',
    ema:       emaAlign === 'bullish',
    volume:    volSpike,
    structure: structure.bias === 'bullish',
  }
  const bearish = {
    sweep:     sweep.sweepHigh,
    fvg:       fvg?.type === 'bearish',
    vwap:      vwapStatus === 'Below',
    ema:       emaAlign === 'bearish',
    volume:    volSpike,
    structure: structure.bias === 'bearish',
  }

  function rawCount(signals) {
    return Object.values(signals).filter(Boolean).length
  }

  function qualifies(signals) {
    const total   = rawCount(signals)
    const special = (signals.sweep ? 1 : 0) + (signals.fvg ? 1 : 0)
    if (total < 3 || (total < 4 && special === 0)) return false
    // Decision-first no-trade filters (strict):
    // - inside value area (VAH–VAL)
    // - VWAP chop
    // - low volume
    if (inValueArea) return false
    if (isVWAPChop)  return false
    if (!volSpike)   return false
    return true
  }

  // ── Build setup object ────────────────────────────────────────────────────
  let setup = null
  const bRaw = rawCount(bullish)
  const rRaw = rawCount(bearish)

  const buildSetup = (dir, signals, sigCount) => {
    const labelMap = {
      sweep:     dir === 'bullish' ? 'Liquidity Sweep (Low)' : 'Liquidity Sweep (High)',
      fvg:       dir === 'bullish' ? 'Bullish FVG'           : 'Bearish FVG',
      vwap:      dir === 'bullish' ? 'Price above VWAP'      : 'Price below VWAP',
      ema:       dir === 'bullish' ? 'EMA 20 > EMA 50'       : 'EMA 20 < EMA 50',
      volume:    'Volume spike confirmed',
      structure: dir === 'bullish' ? 'Market structure: HH/HL' : 'Market structure: LH/LL',
    }
    const typeNames = {
      sweep: 'Liquidity Sweep', fvg: 'FVG', vwap: 'VWAP',
      ema: 'EMA Cross', volume: 'Vol Spike',
      structure: dir === 'bullish' ? 'HH/HL' : 'LH/LL',
    }

    const recentHigh = +Math.max(...candles.slice(-10).map(c => c.high)).toFixed(2)
    const recentLow  = +Math.min(...candles.slice(-10).map(c => c.low)).toFixed(2)

    const invalidation = dir === 'bullish'
      ? +(recentLow  - atr * 0.5).toFixed(2)
      : +(recentHigh + atr * 0.5).toFixed(2)

    const entryLow  = dir === 'bullish'
      ? +(price - atr * 0.3).toFixed(2)
      : +(price - atr * 0.1).toFixed(2)
    const entryHigh = dir === 'bullish'
      ? +(price + atr * 0.1).toFixed(2)
      : +(price + atr * 0.3).toFixed(2)

    // Prefer an actual FVG zone if present (more "precise" than a generic ATR band)
    const fvgZone =
      (dir === 'bullish' && fvg?.type === 'bullish') ? { low: +fvg.low.toFixed(2), high: +fvg.high.toFixed(2) } :
      (dir === 'bearish' && fvg?.type === 'bearish') ? { low: +fvg.low.toFixed(2), high: +fvg.high.toFixed(2) } :
      null

    const entryZone = fvgZone
      ? `${fvgZone.low} – ${fvgZone.high}`
      : `${entryLow} – ${entryHigh}`

    const entryContextParts = []
    if (signals.vwap) entryContextParts.push('VWAP')
    if (signals.fvg)  entryContextParts.push('FVG')
    if (signals.sweep) entryContextParts.push('Liquidity')
    const entryContext = entryContextParts.length ? `${entryContextParts.join(' + ')} zone` : 'Entry zone'

    const setupType = Object.entries(signals)
      .filter(([, v]) => v)
      .map(([k]) => typeNames[k])
      .join(' + ')

    const confidence = +(sigCount / 6).toFixed(2)
    if (confidence < 0.6) return null

    const setupSignals = Object.entries(signals)
      .filter(([, v]) => v)
      .map(([k]) => (
        k === 'sweep' ? 'liquidity' :
        k
      ))

    const setupScore = scoreSetup(setupSignals)
    const tradePlan  = generateTradePlan(dir, price, atr)

    return {
      id:           `${symbol}-${dir}-${Date.now()}`,
      symbol,
      direction:    dir,
      entryZone,
      entryContext,
      expectedMove: +(atr * 3).toFixed(0),
      invalidation,
      tradeIdea:    getOptionSuggestion(symbol, dir, price),
      setupType,
      confidence,
      score:        setupScore,
      signals:      setupSignals,
      atr:          +atr.toFixed(2),
      tradePlan,
      active:       true,
      timestamp:    new Date().toISOString(),
      confirmations: Object.entries(labelMap).map(([k, label]) => ({
        label,
        done: signals[k],
      })),
    }
  }

  if (qualifies(bullish) && bRaw >= rRaw) {
    setup = buildSetup('bullish', bullish, bRaw)
  } else if (qualifies(bearish)) {
    setup = buildSetup('bearish', bearish, rRaw)
  }

  return {
    price,
    change,
    vwapStatus,
    vwap:  +vwap.toFixed(2),
    ema20: +ema20.toFixed(2),
    ema50: +ema50.toFixed(2),
    emaAlign,
    direction,
    trend,
    structure: structure.label,
    marketState,
    volumeSpike: volSpike,
    sparkline: candles.slice(-20).map(c => ({ v: c.close })),
    pdh,
    pdl,
    vah,
    val,
    multiTF,
    setup,
  }
}
