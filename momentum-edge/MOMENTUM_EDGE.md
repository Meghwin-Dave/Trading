# Momentum Edge — Trading Dashboard

A professional real-time momentum trading dashboard built with **React + Vite + Tailwind CSS + Framer Motion** for monitoring NIFTY 50, BANKNIFTY, and FINNIFTY. Features a full strategy detection engine that identifies high-probability setups using Liquidity Sweeps, VWAP, Fair Value Gaps, EMA alignment, Volume Spikes, and Market Structure analysis.

---

## Project Structure

```
momentum-edge/
├── .claude/
│   └── launch.json                   # Claude Preview server config (port 5173)
├── src/
│   ├── data/
│   │   └── mockData.js               # Static reference: SYMBOLS, BASE_PRICES, SYMBOL_META
│   ├── utils/
│   │   ├── indicators.js             # Pure TA: calculateEMA, calculateVWAP, calculateATR, aggregateCandles
│   │   ├── candleSimulator.js        # Realistic OHLCV generator with regime transitions + liquidity sweeps
│   │   ├── strategyEngine.js         # Signal detectors + setup scoring + multi-TF analysis
│   │   └── audioAlert.js             # Web Audio API two-tone beep (no .mp3 needed)
│   ├── hooks/
│   │   ├── useMarketData.js          # Engine loop (5s tick), alert management, market-hours gate
│   │   └── useClock.js               # IST real-time clock hook
│   ├── components/
│   │   ├── Navbar.jsx                # Logo, OPEN/CLOSED badge, IST clock, dark/light toggle
│   │   ├── MarketOverview.jsx        # Grid wrapper for 3 market cards
│   │   ├── MarketCard.jsx            # Price, % change, VWAP, EMA, Market State, sparkline
│   │   ├── Sparkline.jsx             # Recharts AreaChart mini-chart
│   │   ├── MomentumAlerts.jsx        # Alert panel header + AnimatePresence grid
│   │   ├── AlertCard.jsx             # Signal card: setup type, checklist, confidence bar, strength dots
│   │   ├── AnalysisPanel.jsx         # Multi-TF indicator table driven by live engine data
│   │   ├── ChartSection.jsx          # TradingView embed + live PDH/PDL/VWAP from engine
│   │   ├── ControlsPanel.jsx         # Symbol tabs, Intraday, Alerts, Run Scan (disabled when closed)
│   │   └── AlertsHistory.jsx         # Timestamped alert history table
│   ├── App.jsx                       # Root layout + shared state
│   ├── main.jsx                      # React DOM entry
│   └── index.css                     # Tailwind directives + .glass utility
├── tailwind.config.js                # Custom colors, glow animations, dark mode: class
├── vite.config.js                    # Pinned port 5173, strictPort: true
└── package.json
```

---

## Tech Stack

| Tool | Purpose |
|------|---------|
| React 18 + Vite | Framework + HMR build |
| Tailwind CSS v3 | Utility-first styling |
| Framer Motion | Layout animations, glow pulse, card transitions |
| Recharts | Sparkline AreaCharts |
| Lucide React | Icon set |
| Web Audio API | Alert beep (no external file) |
| TradingView Widget | Embedded interactive chart |

---

## Strategy Engine

The core of the dashboard. All logic lives in `src/utils/` and is pure JavaScript — no side effects, easily unit-testable, and ready to swap with a real data feed.

### Signal Detectors (`strategyEngine.js`)

#### 1. Liquidity Sweep
```js
detectLiquiditySweep(candles)
// Bullish: last candle low < 10-bar low BUT close > 10-bar low (rejection off low — stop hunt)
// Bearish: last candle high > 10-bar high BUT close < 10-bar high (rejection off high)
// Returns: { sweepHigh, sweepLow, type, level }
```

#### 2. Fair Value Gap (FVG)
```js
detectFVG(candles)
// Bullish FVG: candle[i-2].high < candle[i].low  → price gap on the way up
// Bearish FVG: candle[i-2].low  > candle[i].high → price gap on the way down
// Returns: { type, high, low, midpoint } | null
```

#### 3. VWAP
```js
calculateVWAP(candles)
// Session VWAP: Σ(TypicalPrice × Volume) / Σ(Volume)
// TypicalPrice = (High + Low + Close) / 3
```

#### 4. EMA Alignment
```js
calculateEMA(values, period)
// EMA-20 > EMA-50 → 'bullish'
// EMA-20 < EMA-50 → 'bearish'
```

#### 5. Volume Spike
```js
isVolumeSpike(candles)
// Last candle volume > 1.5× average of previous 10 candles
```

#### 6. Market Structure
```js
detectMarketStructure(candles)
// Scans last 20 candles for pivot swing highs/lows
// HH/HL (Higher High + Higher Low) → bullish structure
// LH/LL (Lower High + Lower Low)   → bearish structure
// Returns: { label, bias }
```

#### 7. Market State
```js
getMarketState(structure, sweep, fvg)
// Reversal  → sweep + FVG pointing same direction (momentum flip)
// Trending  → clear HH/HL or LH/LL
// Range     → neither
```

### Setup Scoring Logic

A setup fires when signals reach a minimum confluence threshold:

| Condition | Threshold |
|-----------|-----------|
| Has Liquidity Sweep OR FVG (special signal) | ≥ 3 total signals |
| No special signal | ≥ 5 total signals (very rare) |

**6 possible signals per direction:**
`Liquidity Sweep` · `FVG` · `VWAP` · `EMA Cross` · `Volume Spike` · `Market Structure`

**Confidence score** = signals confirmed ÷ 6

### Option Suggestion
```js
getOptionSuggestion(symbol, direction, price)
// Bullish → ATM + 1 strike CE  (e.g. "Buy 48300 CE")
// Bearish → ATM - 1 strike PE  (e.g. "Buy 22350 PE")
// Strike intervals: NIFTY=50, BANKNIFTY=100, FINNIFTY=50
```

---

## Candle Simulator (`candleSimulator.js`)

Generates realistic OHLCV 5-minute candles with market regime transitions. **Swap `next()` with a WebSocket feed to go live.**

### Regimes
| Regime | Drift | Body Size | Volume |
|--------|-------|-----------|--------|
| `trending_up` | +0.075% per candle | Large (60%) | 1.4× base |
| `trending_down` | −0.075% per candle | Large (60%) | 1.4× base |
| `ranging` | 0 | Small (25%) | 0.75× base |

- Regime changes every 15–45 candles (random)
- Ranging appears 2× more often than trending (realistic)

### Liquidity Sweep Events
Every 16–40 candles, a **sweep candle** is injected:
- **Bullish sweep**: Low pierces recent 10-bar low, then closes above it
- **Bearish sweep**: High pierces recent 10-bar high, then closes below it
- Volume is 2.2× base on sweep candles (institutional signature)

### Base Volumes
```
NIFTY:     800,000 / candle
BANKNIFTY: 500,000 / candle
FINNIFTY:  300,000 / candle
```

---

## Market Hours Gate

The engine **only runs during NSE market hours**: Mon–Fri, 09:15–15:30 IST.

| Situation | Behaviour |
|-----------|-----------|
| Inside market hours | Candles advance every 5s, engine scans, alerts fire |
| Outside market hours | Prices frozen, no new candles, no alerts, scan button disabled |
| On app load (market closed) | Market data cards populate with last known prices; no alerts generated |
| "Run Live Scan" button | Shows **"Market Closed"** label and is disabled outside hours |

---

## Real-Time Engine Loop (`useMarketData.js`)

```
Every 5 seconds:
  isMarketOpen()? → NO  → update status badge only
                 → YES → CandleSimulator.next() × 3 symbols
                          scanSymbol() × 3 symbols
                          diff against active alert keys
                          new high-confidence setup? → playAlertBeep() + add to history
                          setState(marketData, multiTFData, alerts)
```

### Return shape
```js
{
  marketOpen,     // boolean — live IST check
  marketData,     // { [symbol]: { price, change, vwapStatus, vwap, ema20, ema50,
                  //               emaAlign, trend, structure, marketState,
                  //               volumeSpike, sparkline, pdh, pdl } }
  multiTFData,    // { [symbol]: { '5m': Analysis, '15m': Analysis, '1D': Analysis } }
  alerts,         // Alert[] — real computed setups, max 12
  history,        // AlertHistory[] — timestamped, max 20
  scanRunning,    // boolean
  runScan,        // () => void — manual trigger
  lastScanTime,   // Date | null
}
```

### Alert deduplication
One active alert per `symbol:direction` key. A new alert for the same symbol+direction only appears after the previous one clears.

### Audio alert
Fires a two-tone descending beep (880Hz → 660Hz) via Web Audio API when confidence ≥ 0.60. No .mp3 file required. Silently suppressed if audio context is blocked (e.g. before first user interaction).

---

## Multi-Timeframe Analysis

For each symbol, the engine computes analysis summaries at three timeframes by aggregating 5m candles:

| TF | Aggregation | Approx candles |
|----|-------------|----------------|
| `5m` | Raw 5m buffer | 65+ |
| `15m` | Every 3 candles merged | 20+ |
| `1D` | Every 12 candles merged | 5+ (hourly intraday) |

Each summary: `{ vwap, ema, structure, volume, oi }`

---

## UI Components

### MarketCard
Now shows two badges per symbol:
- **Trend**: Bullish / Bearish / Neutral
- **Market State**: Trending / Reversal / Range (new)
- **VWAP badge**: Above (green) / Below (red)
- **EMA badge**: ↑ bullish / ↓ bearish / → neutral (new)

### AlertCard
Enhanced with:
- **Setup Type** line — e.g. `Liquidity Sweep + FVG + VWAP` (new)
- **Strength dots** — 5-dot visual meter for confidence (new)
- **Confidence bar** — animated, color-coded
- Inactive alerts shown at 60% opacity instead of hidden

### ControlsPanel
- "Run Live Scan" → disabled + "Market Closed" label outside hours

---

## Design System

### Color Logic
| State | Color |
|-------|-------|
| Bullish | `#00d084` (green) |
| Bearish | `#ff4d6d` (red) |
| Neutral | `#64748b` (slate) |
| Trending | `#3b82f6` (blue) |
| Reversal | `#f97316` (orange) |
| Range | `#64748b` (slate) |
| Brand accent | Blue → Purple gradient |

### Glassmorphism card
```css
.glass {
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.08);
  backdrop-filter: blur(12px);
}
```

### Custom Animations
| Class | Effect |
|-------|--------|
| `animate-pulse_glow_green` | Breathing green box-shadow on active bullish alert |
| `animate-pulse_glow_red` | Breathing red box-shadow on active bearish alert |
| `animate-slide_in` | Y-axis fade-in for new alerts |
| `animate-fade_in` | Opacity fade |

---

## Running Locally

```bash
cd momentum-edge
npm install
npm run dev
# → http://localhost:5173  (port is pinned — won't drift)
```

### Build for production
```bash
npm run build
# Output in dist/
```

---

## Connecting Real Market Data

The simulator is a drop-in replacement for a live feed. To connect Zerodha Kite Connect / Upstox / WebSocket:

**Step 1** — Replace `CandleSimulator.next()` in `useMarketData.js`:
```js
// Instead of:
simsRef.current[sym].next()

// Call your data source:
const candle = await kiteWS.getLatestCandle(sym)
simsRef.current[sym].pushCandle(candle)  // add pushCandle() to CandleSimulator
```

**Step 2** — Keep the same `scanSymbol()` call and return shape — the engine is data-source agnostic.

**Step 3** — For Zerodha specifically:
```js
// Kite Connect WebSocket (kite.trade/docs)
const ticker = new KiteTicker({ api_key, access_token })
ticker.on('ticks', ticks => {
  // map tick to { time, open, high, low, close, volume }
  // call scanSymbol() and setState()
})
ticker.connect()
```

### Add a new symbol
1. Add to `SYMBOLS`, `BASE_PRICES`, `SYMBOL_META` in `mockData.js`
2. Add strike interval in `STRIKE_INTERVAL` in `strategyEngine.js`
3. Add TV symbol map in `ChartSection.jsx`

### Adjust engine tick rate
In `useMarketData.js`, change `5_000` ms in the `setInterval`. For live WebSocket, replace the interval with the socket's `on('tick')` event.

---

## Important Notes
- TradingView widget requires an internet connection; NSE symbols need a TradingView.com account (free)
- All candle data is **simulated** — the `CandleSimulator` produces realistic but synthetic price action
- The strategy engine fires real technical signals on that simulated data
- Not financial advice — execution and risk management are entirely your responsibility
