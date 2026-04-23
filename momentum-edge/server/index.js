/**
 * Upstox Market Data Proxy
 *
 * Architecture:
 *   Frontend <-> Our WS Server <-> Upstox v2 REST API (polling)
 *
 * Why REST and not Upstox WebSocket:
 *   - Browser WebSocket can't connect to Upstox (CORS, no auth headers)
 *   - Upstox v3 WebSocket sends protobuf binary with undocumented schema
 *   - Upstox v2 REST /market-quote/quotes returns clean JSON, confirmed working
 *
 * Flow:
 *   1. Server polls Upstox v2 every 3s for NIFTY/BANKNIFTY/FINNIFTY prices
 *   2. Broadcasts tick events to all connected frontend WebSocket clients
 *   3. On connect: sends historical candles (seeded from Yahoo Finance)
 */

import express from 'express'
import { createServer } from 'http'
import { WebSocketServer, WebSocket } from 'ws'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

// ─── Load .env.local ──────────────────────────────────────────────────────────

function loadEnv() {
  try {
    const content = readFileSync(resolve(__dirname, '../.env.local'), 'utf-8')
    for (const line of content.split('\n')) {
      const t = line.trim()
      if (!t || t.startsWith('#')) continue
      const [k, ...v] = t.split('=')
      if (k) process.env[k.trim()] = v.join('=').trim()
    }
    console.log('✅ Loaded .env.local')
  } catch {
    console.log('⚠️  No .env.local found')
  }
}

loadEnv()

const ACCESS_TOKEN = process.env.VITE_UPSTOX_ACCESS_TOKEN
const PORT         = process.env.PROXY_PORT || 3001
const POLL_MS      = 3000   // poll Upstox every 3 seconds

// Upstox v2 instrument keys
const INSTRUMENTS = {
  NIFTY:     'NSE_INDEX|Nifty 50',
  BANKNIFTY: 'NSE_INDEX|Nifty Bank',
  FINNIFTY:  'NSE_INDEX|Nifty Fin Service',
}

// Yahoo Finance tickers for historical candle seeding
const YAHOO_TICKERS = {
  NIFTY:     '^NSEI',
  BANKNIFTY: '^NSEBANK',
  FINNIFTY:  '^CNXFIN',
}

// ─── Historical candle seeding ────────────────────────────────────────────────

let historicalCandles = {}

async function fetchHistoricalCandles() {
  const now  = Math.floor(Date.now() / 1000)
  const from = now - 86400 * 3
  const result = {}

  for (const [symbol, ticker] of Object.entries(YAHOO_TICKERS)) {
    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=5m&period1=${from}&period2=${now}&includePrePost=false`
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)

      const data  = await res.json()
      const chart = data?.chart?.result?.[0]
      if (!chart) throw new Error('No chart data')

      const { timestamp, indicators } = chart
      const { open, high, low, close, volume } = indicators.quote[0]

      const candles = []
      for (let i = 0; i < timestamp.length; i++) {
        if (!close[i]) continue
        candles.push({
          time:   timestamp[i] * 1000,
          open:   +open[i].toFixed(2),
          high:   +high[i].toFixed(2),
          low:    +low[i].toFixed(2),
          close:  +close[i].toFixed(2),
          volume: volume[i] || 0,
        })
      }

      result[symbol] = candles
      console.log(`📊 ${symbol}: ${candles.length} historical 5m candles loaded`)
    } catch (err) {
      console.warn(`⚠️  Historical fetch failed for ${symbol}: ${err.message}`)
      result[symbol] = []
    }
  }

  historicalCandles = result
}

// ─── Upstox v2 REST polling ───────────────────────────────────────────────────

let pollTimer   = null
let isConnected = false

async function pollUpstox() {
  try {
    const symbols = Object.values(INSTRUMENTS).join(',')
    const url = `https://api.upstox.com/v2/market-quote/quotes?symbol=${encodeURIComponent(symbols)}`

    const res = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${ACCESS_TOKEN}`,
        'Accept':        'application/json',
        'Api-Version':   '2.0',
      }
    })

    if (!res.ok) {
      if (res.status === 401) {
        console.error('❌ Upstox token expired — run: npm run get-token')
        stopPolling()
        broadcast({ type: 'status', connected: false, error: 'Token expired' })
        return
      }
      throw new Error(`HTTP ${res.status}`)
    }

    const json = await res.json()
    if (json.status !== 'success' || !json.data) return

    if (!isConnected) {
      isConnected = true
      broadcast({ type: 'status', connected: true })
      console.log('✅ Upstox REST polling live')
    }

    for (const [symbol, instKey] of Object.entries(INSTRUMENTS)) {
      // v2 uses colon-separated key format in response
      const key  = instKey.replace('|', ':')
      const tick = json.data[key]
      if (!tick?.last_price) continue

      broadcast({
        type:      'tick',
        symbol,
        ltp:       tick.last_price,
        open:      tick.ohlc?.open  ?? 0,
        high:      tick.ohlc?.high  ?? 0,
        low:       tick.ohlc?.low   ?? 0,
        close:     tick.ohlc?.close ?? 0,
        volume:    tick.volume      ?? 0,
        change:    tick.net_change  ?? 0,
        timestamp: Date.now(),
      })
    }
  } catch (err) {
    console.error('❌ Poll error:', err.message)
    if (isConnected) {
      isConnected = false
      broadcast({ type: 'status', connected: false })
    }
  }
}

function startPolling() {
  if (pollTimer) return
  console.log(`🔄 Starting Upstox v2 REST polling every ${POLL_MS / 1000}s...`)
  pollUpstox()   // immediate first poll
  pollTimer = setInterval(pollUpstox, POLL_MS)
}

function stopPolling() {
  if (pollTimer) { clearInterval(pollTimer); pollTimer = null }
  isConnected = false
}

// ─── HTTP + WebSocket server ──────────────────────────────────────────────────

const app    = express()
const server = createServer(app)
const wss    = new WebSocketServer({ server })

function broadcast(msg) {
  const data = JSON.stringify(msg)
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) client.send(data)
  }
}

app.use((req, res, next) => { res.setHeader('Access-Control-Allow-Origin', '*'); next() })

app.get('/api/health', (req, res) => {
  res.json({ upstox: isConnected ? 'connected' : 'disconnected', clients: wss.clients.size })
})

wss.on('connection', (ws, req) => {
  console.log(`🌐 Client connected (${req.socket.remoteAddress}), total: ${wss.clients.size}`)

  ws.send(JSON.stringify({ type: 'status', connected: isConnected }))

  for (const [symbol, candles] of Object.entries(historicalCandles)) {
    if (candles.length > 0) ws.send(JSON.stringify({ type: 'history', symbol, candles }))
  }

  ws.on('close', () => console.log(`🔌 Client disconnected, remaining: ${wss.clients.size}`))
})

// ─── Start ────────────────────────────────────────────────────────────────────

server.listen(PORT, async () => {
  console.log(`\n🚀 Upstox proxy server on port ${PORT}`)
  console.log(`   WS:  ws://localhost:${PORT}`)
  console.log(`   API: http://localhost:${PORT}/api/health\n`)

  if (!ACCESS_TOKEN) {
    console.error('❌ VITE_UPSTOX_ACCESS_TOKEN missing in .env.local')
    return
  }

  await fetchHistoricalCandles()
  startPolling()
})
