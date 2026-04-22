/**
 * TradingView Live Data Connector
 * Fetches live prices from TradingView Desktop via MCP
 * Aggregates into 5-minute candles
 */

const SYMBOLS = {
  NIFTY: 'NSE:NIFTY',
  BANKNIFTY: 'NSE:BANKNIFTY',
  FINNIFTY: 'NSE:FINNIFTY',
}

class TradingViewConnectManager {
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
      console.log('📊 Connecting to TradingView...')

      // Initialize buffers
      for (const sym of Object.keys(SYMBOLS)) {
        this.candles[sym] = []
        this.candleBuffers[sym] = { ticks: [], startTime: null }
        this.callbacks[sym] = []
        this.lastTick[sym] = null
      }

      // Poll TradingView quotes
      await this._pollPrices()
      this.connected = true
      console.log('✅ TradingView connected (polling every 2s)')

      if (onReady) onReady()

      // Poll every 2 seconds for live updates
      this.pollInterval = setInterval(() => this._pollPrices(), 2000)
    } catch (err) {
      console.error('❌ TradingView connection failed:', err.message)
      if (onError) onError(err)
    }
  }

  async _pollPrices() {
    try {
      // Fetch quotes from TradingView via API
      for (const [symbol, tvSymbol] of Object.entries(SYMBOLS)) {
        const quote = await this._getQuote(tvSymbol)
        if (quote) {
          const tick = {
            instrument_token: tvSymbol,
            last_price: quote.last_price,
            timestamp: new Date(),
            volume: quote.volume || 0,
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
              try {
                cb({ symbol, tick })
              } catch (e) {
                console.error(`Callback error for ${symbol}:`, e)
              }
            })
          }
        }
      }
    } catch (err) {
      console.warn('⚠️ TradingView poll error:', err.message)
    }
  }

  async _getQuote(tvSymbol) {
    try {
      // Fetch from localhost API endpoint that returns TV quote data
      const response = await fetch(`/api/tv-quote?symbol=${encodeURIComponent(tvSymbol)}`)
      if (!response.ok) return null

      const data = await response.json()
      return {
        last_price: parseFloat(data.close || 0),
        volume: parseInt(data.volume || 0),
      }
    } catch (err) {
      // Silently fail - TradingView might not be available
      return null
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
      low: +(Math.min(...prices)).toFixed(2),
      close: +(prices[prices.length - 1] || 0).toFixed(2),
      volume: buffer.ticks.reduce((s, t) => s + (t.volume || 0), 0),
    }

    this.candles[symbol].push(candle)
    if (this.candles[symbol].length > 500) this.candles[symbol].shift()

    buffer.ticks = []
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

  getStats() {
    return {
      connected: this.connected,
      mode: 'TradingView Live',
      symbols: Object.keys(SYMBOLS),
      candles: Object.fromEntries(
        Object.entries(this.candles).map(([k, v]) => [k, v.length])
      ),
    }
  }

  disconnect() {
    if (this.pollInterval) clearInterval(this.pollInterval)
    this.connected = false
    console.log('🔌 TradingView disconnected')
  }
}

export const tradingviewManager = new TradingViewConnectManager()
