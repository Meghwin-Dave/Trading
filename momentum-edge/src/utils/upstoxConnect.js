/**
 * Upstox WebSocket wrapper for live market data (FREE).
 * No cost, no minimum balance required.
 *
 * Uses v3 API with authorization flow:
 * 1. Call /v3/feed/market-data-feed/authorize to get authorized WebSocket URL
 * 2. Connect to authorized URL (includes auth token in query params)
 * 3. Send subscription with instrument keys
 *
 * Usage:
 *   const upstoxManager = new UpstoxConnectManager()
 *   await upstoxManager.connect(onReady, onError)
 *   const candles = upstoxManager.getCandles('BANKNIFTY')
 */

const API_KEY = import.meta.env.VITE_UPSTOX_API_KEY
const ACCESS_TOKEN = import.meta.env.VITE_UPSTOX_ACCESS_TOKEN

// Upstox instrument keys for NSE indices (v3 API format)
// Format: "NSE_INDEX|Index Name"
const UPSTOX_INSTRUMENTS = {
  NIFTY:     'NSE_INDEX|Nifty 50',
  BANKNIFTY: 'NSE_INDEX|Nifty Bank',
  FINNIFTY:  'NSE_INDEX|Nifty Fin Service',
}

class UpstoxConnectManager {
  constructor() {
    this.ws = null
    this.connected = false
    this.candles = {}         // { symbol: [candle, candle, ...] }
    this.lastTick = {}        // { symbol: tick }
    this.callbacks = {}       // { symbol: [cb1, cb2, ...] }
    this.candleBuffers = {}   // { symbol: { ticks, startTime } }
  }

  /**
   * Connect to Upstox WebSocket (v3 API).
   * @param {function} onReady - called when connected & subscribed
   * @param {function} onError - called on connection errors
   */
  async connect(onReady, onError) {
    try {
      if (!API_KEY || !ACCESS_TOKEN) {
        throw new Error(
          'Missing Upstox credentials. Set VITE_UPSTOX_API_KEY and VITE_UPSTOX_ACCESS_TOKEN in .env.local\n' +
          'Get them free from: https://upstox.com/open-demat-account'
        )
      }

      console.log('🔌 Initializing Upstox WebSocket (v3 API)...')
      console.log(`   API Key: ${API_KEY.substring(0, 10)}...`)

      // Initialize buffers
      for (const sym of Object.keys(UPSTOX_INSTRUMENTS)) {
        this.candles[sym] = []
        this.candleBuffers[sym] = { ticks: [], startTime: null }
        this.callbacks[sym] = []
        this.lastTick[sym] = null
      }

      // Step 1: Get authorized WebSocket URL from v3 authorize endpoint
      console.log('📡 Getting authorized WebSocket URL...')
      const authResponse = await fetch('https://api.upstox.com/v3/feed/market-data-feed/authorize', {
        headers: {
          'Authorization': `Bearer ${ACCESS_TOKEN}`,
          'Accept': 'application/json',
        },
      })

      if (!authResponse.ok) {
        throw new Error(`Authorization failed: ${authResponse.status}`)
      }

      const authData = await authResponse.json()
      if (authData.status !== 'success') {
        throw new Error(`Authorization error: ${authData.errors?.[0]?.message || 'Unknown error'}`)
      }

      const authorizedWsUrl = authData.data.authorized_redirect_uri
      console.log('✅ Got authorized WebSocket URL')

      // Step 2: Connect to authorized WebSocket URL
      this.ws = new WebSocket(authorizedWsUrl)
      this.ws.binaryType = 'arraybuffer'

      this.ws.onopen = () => {
        console.log('✅ Upstox WebSocket socket opened')

        // Step 3: Subscribe to instruments
        const instruments = Object.values(UPSTOX_INSTRUMENTS)

        const subscribeMessage = {
          guid: `sub-${Date.now()}`,
          method: 'sub',
          data: {
            mode: 'full',
            instrumentKeys: instruments,
          },
        }

        console.log(`📡 Subscribing to ${instruments.length} instruments: ${instruments.join(', ')}`)
        this.ws.send(JSON.stringify(subscribeMessage))

        // Wait for first data or 3s timeout for subscription confirmation
        let dataReceived = false
        const subTimer = setTimeout(() => {
          if (!dataReceived) {
            console.warn('⚠️ No subscription confirmation after 3s, assuming connected')
          }
          this.connected = true
          if (onReady) onReady()
        }, 3000)

        // If we receive any message, treat as confirmation
        const onFirstMessage = () => {
          if (!dataReceived) {
            dataReceived = true
            clearTimeout(subTimer)
            this.connected = true
            console.log('✅ Upstox subscribed and receiving data')
            if (onReady) onReady()
          }
        }
        this._onFirstMessage = onFirstMessage
      }

      this.ws.onmessage = (event) => {
        try {
          // Trigger first message callback if set
          if (this._onFirstMessage) {
            this._onFirstMessage()
            this._onFirstMessage = null
          }

          if (typeof event.data === 'string') {
            const data = JSON.parse(event.data)
            // v3 API sends data in "feeds" or direct format
            if (data.feeds) {
              this.processTicks(data.feeds)
            } else if (data.data) {
              this.processTicks(data.data)
            }
          }
        } catch (e) {
          console.error('Error parsing WebSocket message:', e)
        }
      }

      this.ws.onerror = (err) => {
        const errMsg = err instanceof Error ? err.message : String(err)
        console.error('❌ Upstox WebSocket error:', errMsg)
        this.connected = false
        if (onError) onError(err)
      }

      this.ws.onclose = (closeEvent) => {
        console.warn('⚠️ Upstox WebSocket closed')
        console.warn(`   Code: ${closeEvent.code}, Reason: ${closeEvent.reason}`)
        this.connected = false
      }

      // Timeout safety (30s for initial auth + subscription)
      setTimeout(() => {
        if (!this.connected && onError) {
          onError(new Error('Upstox WebSocket connection timeout (30s)'))
        }
      }, 30_000)

    } catch (err) {
      console.error('❌ Upstox initialization error:', err.message)
      if (onError) onError(err)
    }
  }

  /**
   * Process incoming ticks from Upstox feed.
   * Upstox sends data in format: { instrumentKey: { ltp, close, ... } }
   */
  processTicks(feeds) {
    for (const [instrumentKey, tickData] of Object.entries(feeds)) {
      const symbol = this.getSymbolByInstrument(instrumentKey)
      if (!symbol || !tickData) continue

      // Extract price from Upstox tick
      const lastPrice = tickData.last_price ?? tickData.ltp ?? tickData.close
      if (!lastPrice) continue

      const tick = {
        instrument_token: instrumentKey,
        last_price: lastPrice,
        timestamp: new Date(),
        volume: tickData.volume ?? 0,
      }

      this.lastTick[symbol] = tick

      // Aggregate into 5-minute candle
      const buffer = this.candleBuffers[symbol]
      const tickTime = new Date()
      const candleTime = new Date(tickTime)
      candleTime.setMinutes(Math.floor(candleTime.getMinutes() / 5) * 5, 0, 0)
      candleTime.setMilliseconds(0)

      // New 5-minute candle?
      if (buffer.startTime && candleTime.getTime() !== buffer.startTime.getTime()) {
        this.flushCandle(symbol)
      }

      buffer.startTime = candleTime
      buffer.ticks.push(tick)

      // Call registered callbacks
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
   * Get the most recent tick for a symbol.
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
   */
  onTick(symbol, callback) {
    if (!this.callbacks[symbol]) {
      this.callbacks[symbol] = []
    }
    this.callbacks[symbol].push(callback)
  }

  /**
   * Reverse lookup: Upstox instrument key → symbol.
   */
  getSymbolByInstrument(instrumentKey) {
    for (const [sym, key] of Object.entries(UPSTOX_INSTRUMENTS)) {
      if (key === instrumentKey) {
        return sym
      }
    }
    return null
  }

  /**
   * Gracefully close WebSocket connection.
   */
  disconnect() {
    if (this.ws) {
      try {
        this.ws.close()
      } catch (e) {
        console.warn('Error closing Upstox WebSocket:', e)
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
    for (const sym of Object.keys(UPSTOX_INSTRUMENTS)) {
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
export const upstoxManager = new UpstoxConnectManager()

export default UpstoxConnectManager
