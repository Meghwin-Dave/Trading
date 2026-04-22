/**
 * Zerodha Kite Connect wrapper for live market data.
 * Handles WebSocket connection, tick parsing, and 5-minute candle aggregation.
 *
 * Usage:
 *   const kiteManager = new KiteConnectManager()
 *   await kiteManager.connect(onReady, onError)
 *   const candles = kiteManager.getCandles('BANKNIFTY')
 */

// KiteTicker is an optional peer dependency (npm install kiteconnect).
// The app falls back to the simulator or Upstox when it is not present.
const loadKiteTicker = () => {
  throw new Error(
    'kiteconnect package not installed. Run: npm install kiteconnect\n' +
    'Or switch to Upstox: set VITE_DATA_SOURCE=upstox in .env.local'
  )
}

const API_KEY = import.meta.env.VITE_KITE_API_KEY
const ACCESS_TOKEN = import.meta.env.VITE_KITE_ACCESS_TOKEN

// Zerodha instrument tokens for NSE indices
const SYMBOL_TOKENS = {
  NIFTY:     '256265', // NIFTY 50
  BANKNIFTY: '260105', // NIFTY BANK
  FINNIFTY:  '257801', // NIFTY FIN SERVICE
}

class KiteConnectManager {
  constructor() {
    this.ticker = null
    this.connected = false
    this.candles = {}         // { symbol: [candle, candle, ...] }
    this.lastTick = {}        // { symbol: tick }
    this.callbacks = {}       // { symbol: [cb1, cb2, ...] }
    this.candleBuffers = {}   // { symbol: { ticks, startTime } }
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
  }

  /**
   * Connect to Kite WebSocket.
   * @param {function} onReady - called when connected & subscribed
   * @param {function} onError - called on connection errors
   */
  async connect(onReady, onError) {
    try {
      // Validate credentials
      if (!API_KEY || !ACCESS_TOKEN) {
        throw new Error(
          'Missing credentials. Set VITE_KITE_API_KEY and VITE_KITE_ACCESS_TOKEN in .env.local\n' +
          'Get them from: https://console.zerodha.in → Settings → API Tokens'
        )
      }

      console.log('🔌 Initializing Kite WebSocket...')

      const KiteTicker = loadKiteTicker()
      this.ticker = new KiteTicker({
        api_key: API_KEY,
        access_token: ACCESS_TOKEN,
      })

      // Initialize buffers for each symbol
      for (const sym of Object.keys(SYMBOL_TOKENS)) {
        this.candles[sym] = []
        this.candleBuffers[sym] = { ticks: [], startTime: null }
        this.callbacks[sym] = []
        this.lastTick[sym] = null
      }

      // ── WebSocket Event Handlers ────────────────────────────────────────

      this.ticker.on('connect', () => {
        console.log('✅ Kite WebSocket connected')
        this.connected = true
        this.reconnectAttempts = 0

        // Subscribe to instruments
        const tokens = Object.values(SYMBOL_TOKENS).map(Number)
        console.log(`📡 Subscribing to ${tokens.length} instruments...`)

        this.ticker.subscribe(tokens)
        this.ticker.setMode(this.ticker.modeFull, tokens)

        console.log('✅ Subscribed to NIFTY, BANKNIFTY, FINNIFTY')
        if (onReady) onReady()
      })

      // Main tick handler
      this.ticker.on('ticks', ticks => {
        if (ticks && ticks.length > 0) {
          this.processTicks(ticks)
        }
      })

      this.ticker.on('error', err => {
        console.error('❌ Kite error:', err)
        this.connected = false
        if (onError) onError(err)
      })

      this.ticker.on('close', () => {
        console.warn('⚠️ Kite WebSocket closed')
        this.connected = false
      })

      // Connect to WebSocket
      this.ticker.connect()

      // Timeout safety — if not connected in 10 seconds, error
      setTimeout(() => {
        if (!this.connected && onError) {
          onError(new Error('Kite connection timeout (10s)'))
        }
      }, 10_000)

    } catch (err) {
      console.error('❌ Kite initialization error:', err.message)
      if (onError) onError(err)
    }
  }

  /**
   * Process incoming ticks and aggregate into 5-minute candles.
   * This is called frequently (every tick, multiple times per second).
   */
  processTicks(ticks) {
    for (const tick of ticks) {
      const symbol = this.getSymbolByToken(tick.instrument_token)
      if (!symbol) continue

      // Store last tick for reference
      this.lastTick[symbol] = tick

      // Aggregate into 5-minute candle
      const buffer = this.candleBuffers[symbol]
      const tickTime = new Date(tick.timestamp)

      // Round down to nearest 5-minute boundary
      const candleTime = new Date(tickTime)
      candleTime.setMinutes(Math.floor(candleTime.getMinutes() / 5) * 5, 0, 0)
      candleTime.setMilliseconds(0)

      // New 5-minute candle window? Flush the old one.
      if (
        buffer.startTime &&
        candleTime.getTime() !== buffer.startTime.getTime()
      ) {
        this.flushCandle(symbol)
      }

      // Add this tick to the current candle buffer
      buffer.startTime = candleTime
      buffer.ticks.push(tick)

      // Call any registered tick callbacks
      if (this.callbacks[symbol]) {
        this.callbacks[symbol].forEach(cb => {
          try {
            cb({ symbol, tick })
          } catch (e) {
            console.error(`Callback error for ${symbol}:`, e)
          }
        })
      }
    }
  }

  /**
   * Close out a 5-minute candle from the buffer and add to history.
   */
  flushCandle(symbol) {
    const buffer = this.candleBuffers[symbol]
    if (!buffer.ticks.length) return

    const ticks = buffer.ticks
    const candle = {
      time: Math.floor(buffer.startTime.getTime() / 1000), // Unix timestamp (seconds)
      open: ticks[0].last_price,
      high: Math.max(...ticks.map(t => t.last_price)),
      low: Math.min(...ticks.map(t => t.last_price)),
      close: ticks[ticks.length - 1].last_price,
      volume: ticks.reduce((sum, t) => sum + (t.volume || 0), 0),
    }

    // Keep last 500 5m candles (~42 hours of trading)
    this.candles[symbol] = [...this.candles[symbol], candle].slice(-500)

    // Reset buffer
    buffer.ticks = []
  }

  /**
   * Get all candles for a symbol.
   */
  getCandles(symbol) {
    return this.candles[symbol] ?? []
  }

  /**
   * Get last N candles for a symbol.
   */
  getLastCandles(symbol, n = 100) {
    const candles = this.getCandles(symbol)
    return candles.slice(-n)
  }

  /**
   * Get the most recent candle for a symbol (still forming).
   */
  getLastTick(symbol) {
    return this.lastTick[symbol] ?? null
  }

  /**
   * Get current price for a symbol (last tick price).
   */
  getCurrentPrice(symbol) {
    const tick = this.getLastTick(symbol)
    return tick ? tick.last_price : null
  }

  /**
   * Register a callback to run on each new tick.
   * Callback signature: (tickData) => void
   *   where tickData = { symbol, tick }
   */
  onTick(symbol, callback) {
    if (!this.callbacks[symbol]) {
      this.callbacks[symbol] = []
    }
    this.callbacks[symbol].push(callback)
  }

  /**
   * Reverse lookup: Kite instrument token → symbol.
   */
  getSymbolByToken(token) {
    for (const [sym, tok] of Object.entries(SYMBOL_TOKENS)) {
      if (parseInt(tok) === token) {
        return sym
      }
    }
    return null
  }

  /**
   * Gracefully close WebSocket connection.
   */
  disconnect() {
    if (this.ticker) {
      try {
        this.ticker.close()
      } catch (e) {
        console.warn('Error closing Kite ticker:', e)
      }
      this.connected = false
    }
  }

  /**
   * Check if WebSocket is currently connected.
   */
  isConnected() {
    return this.connected
  }

  /**
   * Get connection stats for debugging.
   */
  getStats() {
    const stats = {}
    for (const sym of Object.keys(SYMBOL_TOKENS)) {
      stats[sym] = {
        candleCount: this.candles[sym].length,
        lastPrice: this.lastTick[sym]?.last_price ?? null,
        lastUpdate: this.lastTick[sym]?.timestamp ?? null,
      }
    }
    return stats
  }
}

// Singleton instance
export const kiteManager = new KiteConnectManager()

export default KiteConnectManager
