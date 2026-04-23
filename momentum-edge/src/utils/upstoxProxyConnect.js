/**
 * Connects to the local backend proxy (server/index.js) which handles
 * the Upstox WebSocket. Browser can't connect to Upstox directly because:
 *   1. Can't send Authorization headers via browser WebSocket
 *   2. Upstox blocks localhost origins (CORS)
 */

const PROXY_WS_URL = 'ws://localhost:3001'

class UpstoxProxyManager {
  constructor() {
    this.ws = null
    this.connected = false
    this.candles = {}
    this.candleBuffers = {}
    this.lastTick = {}
    this.callbacks = {}
    this._onReadyCb = null
    this._onErrorCb = null
    this._reconnectTimer = null
  }

  connect(onReady, onError) {
    this._onReadyCb = onReady
    this._onErrorCb = onError

    for (const sym of ['NIFTY', 'BANKNIFTY', 'FINNIFTY']) {
      this.candles[sym] = []
      this.candleBuffers[sym] = { ticks: [], startTime: null }
      this.lastTick[sym] = null
      this.callbacks[sym] = []
    }

    this._connect()
  }

  _connect() {
    try {
      console.log('🔌 Connecting to Upstox proxy at', PROXY_WS_URL)
      this.ws = new WebSocket(PROXY_WS_URL)

      this.ws.onopen = () => {
        console.log('✅ Connected to Upstox proxy server')
      }

      this.ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)

          if (msg.type === 'status') {
            const wasConnected = this.connected
            this.connected = msg.connected
            if (msg.connected && !wasConnected) {
              console.log('✅ Upstox stream live (via proxy)')
              if (this._onReadyCb) this._onReadyCb()
            } else if (!msg.connected && wasConnected) {
              console.warn('⚠️  Upstox stream disconnected (proxy will reconnect)')
            }
            return
          }

          if (msg.type === 'history') {
            const { symbol, candles } = msg
            if (this.candles[symbol] !== undefined && candles.length > 0) {
              this.candles[symbol] = candles
              console.log(`📊 Seeded ${candles.length} historical candles for ${symbol}`)
            }
            return
          }

          if (msg.type === 'tick') {
            this._processTick(msg)
          }
        } catch (e) {
          console.error('Proxy message parse error:', e)
        }
      }

      this.ws.onerror = (err) => {
        console.error('❌ Proxy WebSocket error — is server/index.js running?')
        if (!this.connected && this._onErrorCb) {
          this._onErrorCb(new Error('Proxy server not reachable. Run: npm run server'))
        }
      }

      this.ws.onclose = () => {
        this.connected = false
        console.warn('⚠️  Proxy WS closed, retrying in 5s...')
        this._reconnectTimer = setTimeout(() => this._connect(), 5000)
      }
    } catch (err) {
      if (this._onErrorCb) this._onErrorCb(err)
    }
  }

  _processTick({ symbol, ltp, volume, timestamp }) {
    if (!this.candles[symbol]) return

    const tick = { last_price: ltp, volume, timestamp: new Date(timestamp) }
    this.lastTick[symbol] = tick

    // Determine which 5-min window this tick belongs to
    const tickTime   = new Date(timestamp)
    const candleTime = new Date(tickTime)
    candleTime.setMinutes(Math.floor(candleTime.getMinutes() / 5) * 5, 0, 0)
    candleTime.setMilliseconds(0)
    const windowStart = candleTime.getTime()

    const arr  = this.candles[symbol]
    const last = arr[arr.length - 1]

    if (last && last.time === windowStart) {
      // Update the in-progress candle — each tick becomes a new close
      last.close  = +ltp.toFixed(2)
      last.high   = Math.max(last.high, ltp)
      last.low    = Math.min(last.low,  ltp)
      last.volume = volume || last.volume
    } else {
      // New 5-min window starts — append a fresh candle
      arr.push({
        time:   windowStart,
        open:   +ltp.toFixed(2),
        high:   +ltp.toFixed(2),
        low:    +ltp.toFixed(2),
        close:  +ltp.toFixed(2),
        volume: volume || 0,
      })
      if (arr.length > 500) arr.shift()
    }

    // Fire tick callbacks for any listeners
    if (this.callbacks[symbol]) {
      for (const cb of this.callbacks[symbol]) {
        try { cb({ symbol, tick }) } catch {}
      }
    }
  }

  isConnected()          { return this.connected }
  getCandles(symbol)     { return this.candles[symbol] || [] }
  getCurrentPrice(symbol){ return this.lastTick[symbol]?.last_price ?? null }
  onTick(symbol, cb)     {
    if (!this.callbacks[symbol]) this.callbacks[symbol] = []
    this.callbacks[symbol].push(cb)
  }
  getStats() {
    return { connected: this.connected, mode: 'Proxy (backend WebSocket)' }
  }
  disconnect() {
    clearTimeout(this._reconnectTimer)
    if (this.ws) this.ws.close()
    this.connected = false
  }
}

export const upstoxProxyManager = new UpstoxProxyManager()
