/**
 * Realistic OHLCV candle simulator with market regime transitions.
 * Produces candles that trigger actual strategy-engine patterns
 * (liquidity sweeps, FVGs, volume spikes, EMA crosses).
 *
 * Swap the `next()` method with a real WebSocket feed when live data is available.
 */

import { BASE_PRICES } from '../data/mockData'

// Regime behaviour params  (drift is per-candle % move)
const REGIME = {
  trending_up:   { drift: +0.00075, driftStd: 0.0003, bodyRatio: 0.60, wickRatio: 0.25, volMult: 1.40 },
  trending_down: { drift: -0.00075, driftStd: 0.0003, bodyRatio: 0.60, wickRatio: 0.25, volMult: 1.40 },
  ranging:       { drift:  0,       driftStd: 0.0005, bodyRatio: 0.25, wickRatio: 0.50, volMult: 0.75 },
}

// Approximate 5-min lot-adjusted volumes
const BASE_VOL = { NIFTY: 800_000, BANKNIFTY: 500_000, FINNIFTY: 300_000 }

/** Box-Muller normal sample */
function randn() {
  let u, v
  do { u = Math.random() } while (u === 0)
  do { v = Math.random() } while (v === 0)
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

export class CandleSimulator {
  constructor(symbol) {
    this.symbol   = symbol
    this.price    = BASE_PRICES[symbol]
    this.baseVol  = BASE_VOL[symbol] ?? 400_000
    this.regime   = 'ranging'
    this.regimeAge      = 0
    this.regimeTTL      = 20 + Math.floor(Math.random() * 25)
    this.sweepIn        = 18 + Math.floor(Math.random() * 22) // candles until next sweep
    this.candles        = []

    // Seed with 65 historical candles so EMA-50 has enough data immediately
    const now = Date.now()
    for (let i = 65; i >= 0; i--) {
      this.candles.push(this._makeCandle(now - i * 5 * 60_000))
    }
  }

  // ── Regime ──────────────────────────────────────────────────────────────

  _advanceRegime() {
    this.regimeAge++
    if (this.regimeAge >= this.regimeTTL) {
      const pool = ['trending_up', 'trending_down', 'ranging', 'ranging']
      this.regime    = pool[Math.floor(Math.random() * pool.length)]
      this.regimeAge = 0
      this.regimeTTL = 15 + Math.floor(Math.random() * 30)
    }
  }

  // ── Candle generators ────────────────────────────────────────────────────

  /** Normal candle consistent with the current regime */
  _makeCandle(time) {
    const cfg   = REGIME[this.regime]
    const drift = cfg.drift + randn() * cfg.driftStd
    const range = this.price * (0.0009 + Math.abs(randn()) * 0.0007)

    const bullish = drift >= 0 ? Math.random() > 0.35 : Math.random() > 0.65
    const body    = range * cfg.bodyRatio * (0.4 + Math.random() * 0.6)
    const upWick  = range * cfg.wickRatio * Math.random()
    const loWick  = range * cfg.wickRatio * Math.random()

    const open  = this.price
    const close = bullish ? open + body : open - body
    this.price  = close * (1 + drift)

    const high   = Math.max(open, close) + upWick
    const low    = Math.min(open, close) - loWick
    const volume = Math.max(1_000, Math.round(this.baseVol * cfg.volMult * Math.max(0.2, 1 + randn() * 0.35)))

    return { time, open: +open.toFixed(2), high: +high.toFixed(2), low: +low.toFixed(2), close: +close.toFixed(2), volume }
  }

  /**
   * Liquidity sweep candle:
   * – Bullish sweep: low pierces below 10-bar low, BUT close back above it (rejection)
   * – Bearish sweep: high pierces above 10-bar high, BUT close back below it (rejection)
   * These are the ICT/SMC "stop-hunt → reversal" candles the strategy engine looks for.
   */
  _makeSweepCandle(time) {
    const lookback    = this.candles.slice(-10)
    const recentHigh  = Math.max(...lookback.map(c => c.high))
    const recentLow   = Math.min(...lookback.map(c => c.low))
    const bullishSweep = Math.random() > 0.5

    const open = this.price
    let high, low, close, volume

    if (bullishSweep) {
      // Spike below recentLow then close above it — strong long signal
      const spike = recentLow * (0.001 + Math.random() * 0.001)
      low    = +(recentLow - spike).toFixed(2)
      close  = +(recentLow + recentLow * 0.0004 + Math.random() * recentLow * 0.001).toFixed(2)
      high   = +(Math.max(open, close) + this.price * 0.0003).toFixed(2)
      this.price = close
      volume = Math.round(this.baseVol * 2.2 * (0.85 + Math.random() * 0.3))
    } else {
      // Spike above recentHigh then close below it — strong short signal
      const spike = recentHigh * (0.001 + Math.random() * 0.001)
      high   = +(recentHigh + spike).toFixed(2)
      close  = +(recentHigh - recentHigh * 0.0004 - Math.random() * recentHigh * 0.001).toFixed(2)
      low    = +(Math.min(open, close) - this.price * 0.0003).toFixed(2)
      this.price = close
      volume = Math.round(this.baseVol * 2.2 * (0.85 + Math.random() * 0.3))
    }

    return {
      time,
      open: +open.toFixed(2), high, low, close, volume,
      _sweep: bullishSweep ? 'bullish' : 'bearish',
    }
  }

  // ── Public API ───────────────────────────────────────────────────────────

  /** Advance one 5-min candle and return it */
  next() {
    this._advanceRegime()
    this.sweepIn--

    let candle
    if (this.sweepIn <= 0) {
      candle = this._makeSweepCandle(Date.now())
      this.sweepIn = 16 + Math.floor(Math.random() * 24)
    } else {
      candle = this._makeCandle(Date.now())
    }

    this.candles.push(candle)
    if (this.candles.length > 120) this.candles.shift()
    return candle
  }

  /** Last N candles (default: all) */
  getCandles(n = 0) {
    return n > 0 ? this.candles.slice(-n) : [...this.candles]
  }

  /** 20-point sparkline for the market card */
  getSparkline() {
    return this.candles.slice(-20).map(c => ({ v: c.close }))
  }

  getCurrentPrice() { return this.price }
  getRegime()       { return this.regime }
}
