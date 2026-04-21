/**
 * Pure technical indicator calculations.
 * All functions are side-effect free and operate on plain arrays/objects.
 */

/**
 * Exponential Moving Average.
 * Returns an array the same length as `values`, padded with the seed SMA
 * for the first (period-1) positions so indexes always align.
 */
export function calculateEMA(values, period) {
  if (!values || values.length === 0) return []
  const p = Math.min(period, values.length)
  const k = 2 / (p + 1)
  const result = []

  // Seed with SMA of first `p` values
  let ema = values.slice(0, p).reduce((a, b) => a + b, 0) / p

  // Pad leading positions
  for (let i = 0; i < p - 1; i++) result.push(ema)
  result.push(ema)

  for (let i = p; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k)
    result.push(ema)
  }
  return result
}

/**
 * Volume Weighted Average Price (session VWAP).
 * Typical price = (H + L + C) / 3
 */
export function calculateVWAP(candles) {
  let tpvSum = 0
  let volSum = 0
  for (const c of candles) {
    const tp = (c.high + c.low + c.close) / 3
    tpvSum += tp * c.volume
    volSum += c.volume
  }
  return volSum > 0 ? tpvSum / volSum : 0
}

/**
 * Average True Range over `period` candles.
 */
export function calculateATR(candles, period = 14) {
  if (candles.length < 2) {
    return candles[0] ? (candles[0].high - candles[0].low) : 50
  }
  const trs = []
  for (let i = 1; i < candles.length; i++) {
    const tr = Math.max(
      candles[i].high - candles[i].low,
      Math.abs(candles[i].high - candles[i - 1].close),
      Math.abs(candles[i].low  - candles[i - 1].close),
    )
    trs.push(tr)
  }
  const slice = trs.slice(-period)
  return slice.reduce((a, b) => a + b, 0) / slice.length
}

/**
 * Aggregate N 5-minute candles into 1 higher-TF candle.
 */
export function aggregateCandles(candles, n) {
  if (n <= 1) return candles
  const result = []
  for (let i = 0; i + n <= candles.length; i += n) {
    const s = candles.slice(i, i + n)
    result.push({
      time: s[0].time,
      open: s[0].open,
      high: Math.max(...s.map(c => c.high)),
      low:  Math.min(...s.map(c => c.low)),
      close: s[s.length - 1].close,
      volume: s.reduce((sum, c) => sum + c.volume, 0),
    })
  }
  return result
}
