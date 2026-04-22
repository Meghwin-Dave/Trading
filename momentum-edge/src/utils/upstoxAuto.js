/**
 * Upstox Auto-Fallback Connector
 * Tries WebSocket first, automatically falls back to REST API polling if WebSocket fails
 */

import { upstoxManager as wsManager } from './upstoxConnect'
import { upstoxRestManager as restManager } from './upstoxRestConnect'

class UpstoxAutoManager {
  constructor() {
    this.activeManager = null
    this.wsManager = wsManager
    this.restManager = restManager
  }

  async connect(onReady, onError) {
    console.log('🔌 Upstox Auto: Attempting WebSocket...')

    let wsConnected = false
    let wsTimeout = null

    const wsOnReady = () => {
      wsConnected = true
      if (wsTimeout) clearTimeout(wsTimeout)
      this.activeManager = this.wsManager
      console.log('✅ Upstox Auto: Using WebSocket mode')
      if (onReady) onReady()
    }

    const wsOnError = (err) => {
      wsConnected = false
      console.warn('⚠️ Upstox Auto: WebSocket failed, falling back to REST API...')
      console.warn('   Error:', err?.message || String(err))
      // Fallback to REST
      this.restManager.connect(
        () => {
          this.activeManager = this.restManager
          console.log('✅ Upstox Auto: Using REST API polling mode')
          if (onReady) onReady()
        },
        onError
      )
    }

    // Set 5-second timeout for WebSocket - if it doesn't connect, fall back
    wsTimeout = setTimeout(() => {
      if (!wsConnected) {
        wsOnError(new Error('WebSocket connection timeout'))
      }
    }, 5000)

    try {
      this.wsManager.connect(wsOnReady, wsOnError)
    } catch (err) {
      wsOnError(err)
    }
  }

  getCandles(symbol) {
    return this.activeManager?.getCandles(symbol) || []
  }

  getLastCandles(symbol, n) {
    return this.activeManager?.getLastCandles(symbol, n) || []
  }

  getCurrentPrice(symbol) {
    return this.activeManager?.getCurrentPrice(symbol)
  }

  onTick(symbol, callback) {
    return this.activeManager?.onTick(symbol, callback)
  }

  getStats() {
    return this.activeManager?.getStats() || { connected: false, mode: 'None' }
  }

  disconnect() {
    this.wsManager.disconnect()
    this.restManager.disconnect()
  }
}

export const upstoxAutoManager = new UpstoxAutoManager()
