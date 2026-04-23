/**
 * Upstox connector — uses the local backend proxy.
 *
 * Browser WebSocket can't connect to Upstox directly (no auth headers,
 * CORS blocks localhost). The proxy server (server/index.js) handles
 * the Upstox connection and streams ticks here via a local WS.
 *
 * Run before the frontend:
 *   npm run server
 */

import { upstoxProxyManager } from './upstoxProxyConnect'

class UpstoxAutoManager {
  constructor() {
    this.activeManager = upstoxProxyManager
  }

  connect(onReady, onError) {
    console.log('🔌 Upstox Auto: Connecting via backend proxy...')
    this.activeManager.connect(onReady, onError)
  }

  isConnected()        { return this.activeManager.isConnected() }
  getCandles(symbol)   { return this.activeManager.getCandles(symbol) }
  getCurrentPrice(s)   { return this.activeManager.getCurrentPrice(s) }
  onTick(sym, cb)      { return this.activeManager.onTick(sym, cb) }
  getStats()           { return this.activeManager.getStats() }
  disconnect()         { this.activeManager.disconnect() }
}

export const upstoxAutoManager = new UpstoxAutoManager()
