/**
 * Upstox REST API connector (fallback when WebSocket fails)
 * Polls market quotes via REST API instead of WebSocket
 * Same interface as upstoxConnect.js for seamless fallback
 *
 * Uses v3 API with proper URL encoding of instrument keys
 */

const API_KEY = import.meta.env.VITE_UPSTOX_API_KEY
const ACCESS_TOKEN = import.meta.env.VITE_UPSTOX_ACCESS_TOKEN

const UPSTOX_INSTRUMENTS = {
  NIFTY:     'NSE_INDEX|Nifty 50',
  BANKNIFTY: 'NSE_INDEX|Nifty Bank',
  FINNIFTY:  'NSE_INDEX|Nifty Fin Service',
}

class UpstoxRestConnectManager {
  constructor() {
    this.candles = {}
    this.lastTick = {}
    this.callbacks = {}
    this.candleBuffers = {}
    this.connected = false
    this.pollInterval = null
  }

  async connect(onReady, onError) {
    try {
      if (!API_KEY || !ACCESS_TOKEN) {
        throw new Error('Missing Upstox credentials')
      }

      console.log('🔄 Connecting to Upstox REST API (polling mode)...')

      // Initialize buffers
      for (const sym of Object.keys(UPSTOX_INSTRUMENTS)) {
        this.candles[sym] = []
        this.candleBuffers[sym] = { ticks: [], startTime: null }
        this.callbacks[sym] = []
        this.lastTick[sym] = null
      }

      // First poll immediately
      await this._pollPrices()
      this.connected = true
      console.log('✅ Upstox REST API connected (polling every 5s)')

      // Then poll every 5 seconds
      this.pollInterval = setInterval(() => this._pollPrices(), 5000)

      if (onReady) onReady()
    } catch (err) {
      console.error('❌ Upstox REST connection failed:', err.message)
      if (onError) onError(err)
    }
  }

  async _pollPrices() {
    try {
      // Try to poll each instrument individually (more reliable than batch)
      for (const [symbol, instrumentKey] of Object.entries(UPSTOX_INSTRUMENTS)) {
        try {
          // v3 API endpoint with proper URL encoding
          const encodedKey = encodeURIComponent(instrumentKey)
          const url = `https://api.upstox.com/v3/market/quotes?instrument_key=${encodedKey}`

          const response = await fetch(url, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${ACCESS_TOKEN}`,
              'Accept': 'application/json',
            },
          })

          if (!response.ok) {
            if (response.status !== 404) {
              const errorText = await response.text()
              console.warn(`⚠️ Upstox API returned ${response.status} for ${symbol}`)
            }
            continue
          }

          const data = await response.json()
          if (data.status === 'success' && data.data) {
            this.processTicks({ [instrumentKey]: data.data })
          }
        } catch (err) {
          // Silently continue to next instrument
          continue
        }
      }
    } catch (err) {
      console.warn('⚠️ Upstox REST poll error:', err.message)
    }
  }

  processTicks(data) {
    if (!data.data) return

    for (const [instrumentKey, quoteData] of Object.entries(data.data)) {
      const symbol = this.getSymbolByInstrument(instrumentKey)
      if (!symbol || !quoteData.ltp) continue

      const lastPrice = quoteData.ltp
      const tick = {
        instrument_token: instrumentKey,
        last_price: lastPrice,
        timestamp: new Date(),
        volume: quoteData.volume || 0,
      }

      this.lastTick[symbol] = tick

      // Aggregate into 5-minute candle
      const buffer = this.candleBuffers[symbol]
      const tickTime = new Date()
      const candleTime = new Date(tickTime)
      candleTime.setMinutes(Math.floor(candleTime.getMinutes() / 5) * 5, 0, 0)

      if (buffer.startTime && candleTime.getTime() !== buffer.startTime.getTime()) {
        this.flushCandle(symbol)
      }

      buffer.startTime = candleTime
      buffer.ticks.push(tick)

      // Trigger callbacks
      if (this.callbacks[symbol]) {
        this.callbacks[symbol].forEach(cb => {
          try { cb({ symbol, tick }) }
          catch (e) { console.error(`Callback error for ${symbol}:`, e) }
        })
      }
    }
  }

  flushCandle(symbol) {
    const buffer = this.candleBuffers[symbol]
    if (buffer.ticks.length === 0) return

    const prices = buffer.ticks.map(t => t.last_price)
    const candle = {
      time: buffer.startTime.getTime(),
      open: +(prices[0] || 0).toFixed(2),
      high: +(Math.max(...prices)).toFixed(2),
      low:  +(Math.min(...prices)).toFixed(2),
      close: +(prices[prices.length - 1] || 0).toFixed(2),
      volume: buffer.ticks.reduce((s, t) => s + (t.volume || 0), 0),
    }

    this.candles[symbol].push(candle)
    if (this.candles[symbol].length > 500) this.candles[symbol].shift()

    buffer.ticks = []
  }

  getSymbolByInstrument(instrumentKey) {
    for (const [sym, key] of Object.entries(UPSTOX_INSTRUMENTS)) {
      if (key === instrumentKey) return sym
    }
    return null
  }

  getCandles(symbol) {
    return this.candles[symbol] || []
  }

  getLastCandles(symbol, n = 100) {
    const candles = this.candles[symbol] || []
    return candles.slice(-n)
  }

  getCurrentPrice(symbol) {
    const tick = this.lastTick[symbol]
    return tick ? tick.last_price : null
  }

  onTick(symbol, callback) {
    if (!this.callbacks[symbol]) this.callbacks[symbol] = []
    this.callbacks[symbol].push(callback)
  }

  isConnected() {
    return this.connected
  }

  getStats() {
    return {
      connected: this.connected,
      mode: 'REST API (polling)',
      symbols: Object.keys(UPSTOX_INSTRUMENTS),
      candles: Object.fromEntries(
        Object.entries(this.candles).map(([k, v]) => [k, v.length])
      ),
    }
  }

  disconnect() {
    if (this.pollInterval) clearInterval(this.pollInterval)
    this.connected = false
    console.log('🔌 Upstox REST disconnected')
  }
}

export const upstoxRestManager = new UpstoxRestConnectManager()
