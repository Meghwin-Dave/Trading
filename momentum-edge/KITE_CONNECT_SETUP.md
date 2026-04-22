# Kite Connect Integration Guide

Connect Momentum Edge to **live Zerodha market data** in 5 steps.

---

## Step 1: Get Zerodha API Credentials

### 1.1 Create a Zerodha Account
- Go to [zerodha.com](https://zerodha.com)
- Sign up for a **trading account** (not just demat)
- Verify identity & complete KYC

### 1.2 Generate API Key
1. Login to Zerodha Console: https://console.zerodha.in
2. Go to **Settings** → **API Tokens**
3. Click **Generate New Token**
4. Fill in:
   - **Token name**: `Momentum Edge` (or your choice)
   - **Redirect URL**: `http://localhost:5173` (for local dev)
   - **IP whitelisting**: Enable (add your IP)
5. **Save API Key** (you'll need it in Step 2)

You'll get:
- **API Key** (public, ~32 chars)
- **API Secret** (keep private!)

### 1.3 Generate Access Token
You need an access token to authenticate requests. Two ways:

**Option A: Web Login (Easiest)**
```bash
# 1. User logs in via browser
# 2. Redirect captures request_token in URL
# 3. Exchange for access_token (see Step 3.3 below)
```

**Option B: Manual Token via Console**
1. Go to console.zerodha.in → **Settings** → **API Tokens**
2. Find your token, click **Generate Access Token**
3. Copy the access token (expires in 24 hours)

---

## Step 2: Install Dependencies

```bash
cd momentum-edge
npm install kiteconnect
```

---

## Step 3: Set Up Environment Variables

### 3.1 Create `.env.local`
```bash
# .env.local
VITE_KITE_API_KEY=YOUR_API_KEY_HERE
VITE_KITE_ACCESS_TOKEN=YOUR_ACCESS_TOKEN_HERE
VITE_USE_REAL_DATA=true
```

⚠️ **NEVER commit `.env.local` to git!**

Add to `.gitignore`:
```
.env.local
.env.*.local
```

### 3.2 Access in React
```js
const API_KEY = import.meta.env.VITE_KITE_API_KEY
const ACCESS_TOKEN = import.meta.env.VITE_KITE_ACCESS_TOKEN
```

---

## Step 4: Create Kite Connect Wrapper

### 4.1 New File: `src/utils/kiteConnect.js`

```js
/**
 * Zerodha Kite Connect wrapper for live market data.
 * Handles WebSocket connection, tick parsing, and candle aggregation.
 */

import KiteTicker from 'kiteconnect/dist/KiteTicker'

const API_KEY = import.meta.env.VITE_KITE_API_KEY
const ACCESS_TOKEN = import.meta.env.VITE_KITE_ACCESS_TOKEN

// Map NSE symbols to Kite instrument tokens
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
    this.candleBuffers = {}   // Aggregate ticks into 5m candles
  }

  /**
   * Connect to Kite WebSocket.
   * @param {function} onReady - called when connected
   * @param {function} onError - called on error
   */
  async connect(onReady, onError) {
    try {
      if (!API_KEY || !ACCESS_TOKEN) {
        throw new Error('Missing VITE_KITE_API_KEY or VITE_KITE_ACCESS_TOKEN in .env.local')
      }

      this.ticker = new KiteTicker({
        api_key: API_KEY,
        access_token: ACCESS_TOKEN,
      })

      // Initialize candle buffers
      for (const sym of Object.keys(SYMBOL_TOKENS)) {
        this.candles[sym] = []
        this.candleBuffers[sym] = { ticks: [], startTime: null }
        this.callbacks[sym] = []
      }

      // WebSocket event handlers
      this.ticker.on('connect', () => {
        console.log('✅ Kite WebSocket connected')
        this.connected = true
        
        // Subscribe to instruments
        const tokens = Object.values(SYMBOL_TOKENS).map(Number)
        this.ticker.subscribe(tokens)
        this.ticker.setMode(this.ticker.modeFull, tokens)
        
        if (onReady) onReady()
      })

      this.ticker.on('ticks', ticks => {
        this.processTicks(ticks)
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

      // Connect
      this.ticker.connect()

    } catch (err) {
      console.error('❌ Kite setup error:', err.message)
      if (onError) onError(err)
    }
  }

  /**
   * Process incoming ticks and aggregate into 5-minute candles.
   */
  processTicks(ticks) {
    for (const tick of ticks) {
      const symbol = this.getSymbolByToken(tick.instrument_token)
      if (!symbol) continue

      this.lastTick[symbol] = tick

      // Aggregate into 5m candle
      const buffer = this.candleBuffers[symbol]
      const tickTime = new Date(tick.timestamp)
      const candleTime = new Date(tickTime)
      candleTime.setMinutes(Math.floor(candleTime.getMinutes() / 5) * 5, 0, 0)

      // New 5m candle?
      if (buffer.startTime && candleTime.getTime() !== buffer.startTime.getTime()) {
        this.flushCandle(symbol)
      }

      buffer.startTime = candleTime
      buffer.ticks.push(tick)

      // Call registered callbacks
      if (this.callbacks[symbol]) {
        this.callbacks[symbol].forEach(cb => cb({ symbol, tick }))
      }
    }
  }

  /**
   * Close out a 5-minute candle and add to history.
   */
  flushCandle(symbol) {
    const buffer = this.candleBuffers[symbol]
    if (!buffer.ticks.length) return

    const ticks = buffer.ticks
    const candle = {
      time: buffer.startTime.getTime() / 1000, // Unix timestamp
      open: ticks[0].last_price,
      high: Math.max(...ticks.map(t => t.last_price)),
      low: Math.min(...ticks.map(t => t.last_price)),
      close: ticks[ticks.length - 1].last_price,
      volume: ticks.reduce((sum, t) => sum + (t.volume || 0), 0),
    }

    this.candles[symbol] = [...this.candles[symbol], candle].slice(-500) // Keep last 500 candles
    buffer.ticks = []
  }

  /**
   * Get candles for a symbol.
   */
  getCandles(symbol) {
    return this.candles[symbol] ?? []
  }

  /**
   * Get last tick for a symbol.
   */
  getLastTick(symbol) {
    return this.lastTick[symbol] ?? null
  }

  /**
   * Register callback when new tick arrives.
   */
  onTick(symbol, callback) {
    if (!this.callbacks[symbol]) this.callbacks[symbol] = []
    this.callbacks[symbol].push(callback)
  }

  /**
   * Reverse lookup: token → symbol.
   */
  getSymbolByToken(token) {
    for (const [sym, tok] of Object.entries(SYMBOL_TOKENS)) {
      if (parseInt(tok) === token) return sym
    }
    return null
  }

  /**
   * Close WebSocket connection.
   */
  disconnect() {
    if (this.ticker) {
      this.ticker.close()
      this.connected = false
    }
  }

  /**
   * Get connection status.
   */
  isConnected() {
    return this.connected
  }
}

export const kiteManager = new KiteConnectManager()
```

---

## Step 5: Update `useMarketData.js`

Replace the simulator with Kite Connect:

### 5.1 Import Kite Manager
```js
import { kiteManager } from '../utils/kiteConnect'

const USE_REAL_DATA = import.meta.env.VITE_USE_REAL_DATA === 'true'
```

### 5.2 Modify Initialization

Replace the `useEffect` init block:

```js
useEffect(() => {
  if (USE_REAL_DATA) {
    // Connect to Kite WebSocket
    kiteManager.connect(
      () => {
        console.log('✅ Kite connected, populating initial data...')
        // Seed market data from Kite
        engineRef.current()
      },
      (err) => {
        console.error('❌ Kite connection failed:', err)
        // Fallback to simulator
        initSimulator()
      }
    )
  } else {
    // Use simulator
    initSimulator()
  }

  return () => {
    if (USE_REAL_DATA) kiteManager.disconnect()
  }
}, [])

function initSimulator() {
  simsRef.current = {}
  for (const sym of SYMBOLS) {
    simsRef.current[sym] = new CandleSimulator(sym)
  }
  // ... rest of init
}
```

### 5.3 Modify Main Engine Loop

```js
useEffect(() => {
  if (USE_REAL_DATA) {
    // Real data: engine runs on each tick
    const tickCallbacks = {}
    for (const sym of SYMBOLS) {
      tickCallbacks[sym] = () => {
        if (isMarketOpen()) {
          engineRef.current()
        }
      }
      kiteManager.onTick(sym, tickCallbacks[sym])
    }
    return () => {
      // Cleanup if needed
    }
  } else {
    // Simulator: engine runs every 5 seconds
    const id = setInterval(() => {
      if (!simsRef.current) return
      setMarketOpen(isMarketOpen())
      if (!isMarketOpen()) return
      for (const sym of SYMBOLS) simsRef.current[sym].next()
      engineRef.current()
    }, 5_000)
    return () => clearInterval(id)
  }
}, [])
```

### 5.4 Modify Engine Function

```js
engineRef.current = () => {
  if (USE_REAL_DATA) {
    // Get candles from Kite
    const newMarketData = {}
    const freshSetups = []

    for (const sym of SYMBOLS) {
      const candles = kiteManager.getCandles(sym)
      if (candles.length < 20) continue

      const result = scanSymbol(sym, candles, prevCloseRef.current[sym] ?? 0)
      if (result) {
        newMarketData[sym] = result
        if (result.setup) freshSetups.push(result.setup)
      }
    }

    // Rest of engine logic...
    setMarketData(newMarketData)
    // ... etc
  } else {
    // Simulator logic (existing)
    // ...
  }
}
```

---

## Step 6: Add Connection Status UI

Create `src/components/ConnectionStatus.jsx`:

```jsx
import { Wifi, WifiOff } from 'lucide-react'

export default function ConnectionStatus({ isConnected, darkMode }) {
  return (
    <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold ${
      isConnected
        ? 'bg-green-500/15 text-green-400 border border-green-500/25'
        : 'bg-red-500/15 text-red-400 border border-red-500/25'
    }`}>
      {isConnected ? <Wifi size={12} /> : <WifiOff size={12} />}
      {isConnected ? 'Live Data' : 'Simulated'}
    </div>
  )
}
```

Add to `Navbar.jsx`:
```jsx
<ConnectionStatus isConnected={liveDataActive} darkMode={darkMode} />
```

---

## Step 7: Testing

### 7.1 Test with Simulator First
```bash
# .env.local
VITE_USE_REAL_DATA=false
npm run dev
# Should see "Simulated" badge in navbar
```

### 7.2 Test Kite Connection (Paper Trading)
```bash
# .env.local
VITE_USE_REAL_DATA=true
VITE_KITE_API_KEY=your_api_key
VITE_KITE_ACCESS_TOKEN=your_token
npm run dev
# Should see "Live Data" badge and real prices
```

**Check browser console** for:
```
✅ Kite WebSocket connected
✅ Subscribed to NIFTY, BANKNIFTY, FINNIFTY
```

### 7.3 Common Errors

| Error | Fix |
|-------|-----|
| `Missing VITE_KITE_API_KEY` | Add to `.env.local` |
| `401 Unauthorized` | Token expired — regenerate in console.zerodha.in |
| `Connection timeout` | Check IP whitelisting in Zerodha console |
| `No candles appearing` | Market might be closed (09:15–15:30 IST weekdays only) |

---

## Step 8: Go Live (Real Money Trading)

⚠️ **CRITICAL CHECKLIST:**

- [ ] Paper trade for **2–4 weeks minimum** on real data
- [ ] Track every trade (entry, exit, profit/loss)
- [ ] Verify win rate ≥ 55% before risking real money
- [ ] Use 1% risk per trade maximum
- [ ] Stop losses are **non-negotiable**
- [ ] Never trade alone — have someone monitoring

---

## Troubleshooting

### WebSocket Disconnects
Kite closes connections after 24 hours. Regenerate token:
```js
// In useMarketData.js, add auto-reconnect
useEffect(() => {
  const reconnectInterval = setInterval(() => {
    if (!kiteManager.isConnected() && USE_REAL_DATA) {
      console.log('Reconnecting to Kite...')
      kiteManager.connect()
    }
  }, 60_000) // Check every minute
  return () => clearInterval(reconnectInterval)
}, [])
```

### Lagging Updates
If candles feel delayed:
1. Check network latency (DevTools Network tab)
2. Verify you're subscribed to correct token
3. Check Zerodha server status (status.zerodha.com)

### Backfill Historical Data
Kite only gives you **live ticks going forward**. For candles older than "now":
```js
// Use Kite REST API to fetch historical data
const historical = await kite.getHistoricalData(instrumentToken, interval, fromDate, toDate)
```

---

## Production Deployment

When deploying to production:

1. **Use environment secrets** (not `.env.local`)
   ```bash
   # Vercel / hosting platform
   VITE_KITE_API_KEY=xxx
   VITE_KITE_ACCESS_TOKEN=xxx
   ```

2. **Rotate tokens regularly** — regenerate every 30 days

3. **Monitor connection health**
   ```js
   setInterval(() => {
     if (!kiteManager.isConnected()) {
       // Alert ops team
       notifySlack('Kite connection lost!')
     }
   }, 300_000) // Every 5 minutes
   ```

4. **Log all trades** for compliance/audit

---

## Summary

| Component | File | Purpose |
|-----------|------|---------|
| Kite Manager | `src/utils/kiteConnect.js` | WebSocket, tick aggregation, candle building |
| Data Hook | `src/hooks/useMarketData.js` | Swaps simulator ↔ real data |
| Environment | `.env.local` | Credentials & feature toggle |
| UI Status | `src/components/ConnectionStatus.jsx` | Shows live/simulated badge |

**Once connected, everything else works the same** — the strategy engine doesn't care if candles are real or simulated. 🚀
