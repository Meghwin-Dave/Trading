# 🎯 Momentum Edge - Adaptive Intraday Options Trading Engine

A real-time, adaptive options trading system for Indian indices (NIFTY, BANKNIFTY, FINNIFTY) using live Upstox WebSocket data with machine learning-based confidence adjustment.

---

## ✨ Features

- **Live Market Data**: Real-time WebSocket streaming from Upstox v3 API
- **Adaptive Intelligence**: Learns from past trades to improve future decisions
- **Smart Confidence Scoring**: Adjusts trade confidence based on pattern performance
- **Pattern Recognition**: Identifies high-probability setups with win rate tracking
- **Risk Management**: Automatic stop loss and target calculation
- **Performance Dashboard**: Real-time metrics, win rates, P&L tracking
- **Trade Logging**: Full trade history with outcomes for continuous learning
- **Signal Stability**: 60-second trade validity to prevent whipsaw trades

---

## 🚀 QUICK START

### Prerequisites
- Node.js 16+ installed
- npm or yarn
- Upstox account with API credentials
- Browser (Chrome/Firefox recommended)

### 1️⃣ Installation

```bash
cd D:\Trading\momentum-edge
npm install
```

### 2️⃣ Configure Credentials

Edit `.env.local`:

```env
VITE_USE_REAL_DATA=true
VITE_DATA_SOURCE=upstox

VITE_UPSTOX_API_KEY=your_api_key_here
VITE_UPSTOX_ACCESS_TOKEN=your_access_token_here
```

**Get credentials from:** https://upstox.com/api-console/

### 3️⃣ Start Dev Server

```bash
npm run dev
```
Kill the process using port 5173 (best)
Step 1: Find the process
netstat -ano | findstr :5173
You’ll get something like:
TCP    0.0.0.0:5173     ...     LISTENING     12345
👉 Note the PID (last number, e.g. 12345)
Output:
```
✅ Local:   http://localhost:5173/
```

### 4️⃣ Open in Browser

Navigate to: **http://localhost:5173**

---

## 📊 Understanding the Dashboard

### Performance Section (Top)
- **Overall Win Rate**: % of winning trades
- **Total P&L**: Cumulative profit/loss
- **Time-based Performance**: Morning/Midday/Closing stats
- **Setup Performance**: Win rate by pattern type

### Best Trade Card (Center)
```
🎯 BUY CALL
Index: BANKNIFTY
Strike: 51000 CE
Entry: ₹245
Stop Loss: ₹220
Target: ₹290
Confidence: 78%
```

**Confidence Indicators:**
- 🟢 **75%+**: High confidence, actionable
- 🟡 **60-75%**: Moderate, use caution
- 🔴 **<60%**: Low confidence, skip

### Recent Trades (Bottom)
- Last 10 suggestions
- Mark outcomes: **WIN** / **LOSS** / **BREAKEVEN**
- System learns automatically

---

## 🧠 How It Works

### 1. Market Analysis
- Streams live prices from Upstox WebSocket
- Analyzes trend, VWAP, volume, volatility
- Validates data freshness (< 2 seconds)

### 2. Pattern Matching
- Matches current setup against historical patterns
- Filters patterns with < 20 trades or < 50% win rate
- Weights recent performance (last 2-3 trades)

### 3. Confidence Calculation
```
score = 
  (trend_strength * 0.25) +
  (vwap_alignment * 0.20) +
  (volume * 0.15) +
  (volatility * 0.15) +
  (pattern_win_rate * 0.25)

confidence = score + (pattern_win_rate - 50) * 0.3 - (loss_streak * 5)
confidence = clamp(confidence, 0, 95)
```

### 4. Trade Decision
- Only generates trade if confidence ≥ 75%
- Avoids patterns with 2+ consecutive losses
- Rejects if volatility is LOW and volume is LOW
- Maintains signal stability for 60 seconds

### 5. Continuous Learning
- Records every trade suggestion
- Tracks actual outcomes (WIN/LOSS/BREAKEVEN)
- Updates pattern win rates
- Adjusts future confidence based on results

---

## 🔌 WebSocket Connection Status

Check browser console (F12 → Console):

**Connected:**
```
✅ Upstox WebSocket connected (polling every 5s)
✅ Subscribed to NIFTY, BANKNIFTY, FINNIFTY
```

**Failed:**
```
❌ Upstox connection failed
⚠️ Falling back to REST API polling
```

---

## 💰 Paper Trading vs Live

### Paper Trading (Default)
- **No real money at risk**
- Simulated execution with realistic slippage
- Perfect for testing and learning
- Change `.env.local`: `VITE_USE_REAL_DATA=false`

### Live Trading (Advanced)
- Requires active Upstox account
- Start with 1-2 lots only
- Always use stop losses
- Monitor positions actively

---

## ⚠️ Risk Disclaimers

**CRITICAL WARNINGS:**

1. **Options can lose 100% of capital**
   - Options are leveraged instruments
   - Time decay works against you
   - Price gaps can exceed stop loss

2. **Past performance ≠ Future results**
   - Historical win rates may not repeat
   - Market conditions change
   - Black swan events happen

3. **Start Small**
   - Paper trade for 2+ weeks first
   - Trade 1 lot maximum initially
   - Scale only after consistent wins

4. **Always Use Stop Loss**
   - Never trade without SL
   - Set SL at market open
   - Don't move SL against you

5. **Monitor Actively**
   - Don't set and forget
   - Check trades hourly
   - Be ready to exit early if needed

**This system provides suggestions, not guaranteed profits. Trade at your own risk.**

---

## 🔧 Troubleshooting

### "No trades appearing"
**Issue**: Market conditions don't meet minimum thresholds

**Fix**:
```
✅ Is market open? (9:15 AM - 3:30 PM IST, weekdays only)
✅ Is WebSocket connected? (Check console)
✅ Do prices update every 1-2 seconds? (Not static)
✅ Is volume HIGH? (System requires good liquidity)
```

### "WebSocket connection failed"
**Issue**: Upstox API authentication error

**Fix**:
```
✅ Verify credentials in .env.local
✅ Check token hasn't expired (valid 3 hours)
✅ Confirm internet connection
✅ Restart: npm run dev
```

### "Trade showing but no execution"
**Issue**: System shows suggestion, doesn't auto-execute

**Fix**:
```
✅ Manually execute on Upstox app/web
✅ Mark outcome in dashboard (WIN/LOSS)
✅ System learns from your outcomes
```

### "Confidence suddenly drops"
**Issue**: Pattern had recent losses

**Fix**:
```
✅ System avoids patterns with 2+ consecutive losses
✅ Wait for pattern to prove itself again (3+ wins)
✅ Or switch to different patterns
```

---

## 📈 Performance Metrics

### Trade Quality Score (0-100)
```
70+ = Trade generated
<70 = NO TRADE
```

### Confidence Adjustments
- Pattern win rate > 65% → +boost
- Recent 2 losses → -10 confidence
- 3 consecutive losses → trade disabled
- Max confidence capped at 95

### Learning Updates
- Win rate updates after each trade
- Recent performance weighted 2x
- Patterns with < 20 trades marked as unreliable

---

## 🏗️ Project Structure

```
D:\Trading\momentum-edge\
├── src/
│   ├── components/
│   │   ├── BestTradeCard.jsx        # Trade suggestion display
│   │   ├── PerformanceDashboard.jsx # Metrics & analytics
│   │   └── AlertsHistory.jsx        # Trade log
│   ├── hooks/
│   │   └── useMarketData.js         # Live data + strategy engine
│   ├── utils/
│   │   ├── upstoxConnect.js         # WebSocket (v3 API)
│   │   ├── upstoxAuto.js            # Auto fallback
│   │   ├── upstoxRestConnect.js     # REST fallback
│   │   ├── strategyEngine.js        # Trade logic
│   │   ├── adaptiveEngine.js        # Learning system
│   │   └── audioAlert.js            # Trade notifications
│   ├── data/
│   │   └── mockData.js              # Symbol definitions
│   └── App.jsx                      # Main component
├── .env.local                       # Credentials (git-ignored)
└── package.json
```

---

## 🎯 Next Steps

1. **Verify Live Data** (2-5 minutes)
   - Watch prices update in real-time
   - Check WebSocket logs
   - Confirm indices streaming

2. **Observe Trade Suggestions** (10-30 minutes)
   - Note which patterns appear
   - Watch confidence scores
   - Understand market conditions

3. **Log Outcomes** (if paper trading)
   - Mark CALL/PUT suggestions as WIN/LOSS
   - Watch win rate update
   - See confidence adjust

4. **Paper Trade** (1-2 weeks minimum)
   - Execute suggestions manually
   - Track real P&L
   - Validate system works

5. **Go Live** (only if confident)
   - Start with 1 lot
   - Use strict stop losses
   - Scale gradually

---

## 🛠️ Development

### Available Scripts

```bash
npm run dev      # Start dev server
npm run build    # Build for production
npm run preview  # Preview production build
npm run lint     # Run ESLint
```

### Tech Stack
- **React 18** - UI framework
- **Vite** - Build tool
- **WebSocket** - Live market data
- **localStorage** - Trade persistence
- **TailwindCSS** - Styling (implied by components)

---

## 📝 API Integration

### Upstox v3 API
- **WebSocket Feed**: `wss://wsfeeder-api.upstox.com/market-data-feeder/v3/...`
- **Authorization**: `/v3/feed/market-data-feed/authorize`
- **Instruments**: NSE_INDEX|Nifty 50, NSE_INDEX|Nifty Bank, etc.

### Market Data
- Price updates: every 1-2 seconds
- Candle aggregation: 5-minute bars
- Indices tracked: NIFTY, BANKNIFTY, FINNIFTY

---

## 📊 Sample Trade Output

```json
{
  "action": "BUY CALL",
  "index": "BANKNIFTY",
  "strike": "51000",
  "entry_price": "245",
  "stop_loss": "220",
  "target": "290",
  "confidence": 78,
  "score": 75,
  "validity_seconds": 60,
  "reason": "Breakout above VWAP + volume spike + bullish trend",
  "pattern_matched": "Momentum Breakout",
  "pattern_win_rate": 68,
  "data_latency_ms": 450
}
```

---

## 🔐 Security Notes

- **Credentials**: Store in `.env.local`, never commit
- **Token Refresh**: Tokens expire in ~3 hours, system won't reconnect
- **Data**: Trade history stored in browser localStorage
- **No Backend**: All processing client-side (more private)

---

## 🤝 Contributing

Found a bug? Have suggestions? 
- Check existing trade patterns for accuracy
- Validate confidence calculations
- Test edge cases (market gaps, low volume)

---

## 📄 License

This is a personal trading system. Use at your own risk.

---

## ⚡ Quick Commands

```bash
# Start trading
npm run dev

# Check WebSocket in console
F12 → Console → look for "✅ Upstox connected"

# View trades
http://localhost:5173 → "Recent Trades" section

# Mark outcome
Click WIN / LOSS / BREAKEVEN on any trade

# Reset data
Open DevTools → Application → localStorage → Clear
```

---

## 📞 Support

**System Issues:**
1. Check console logs (F12)
2. Verify credentials in `.env.local`
3. Confirm market is open (9:15 AM - 3:30 PM IST)
4. Restart: `npm run dev`

**Trading Questions:**
- Review Performance Dashboard metrics
- Check pattern win rates for your setup
- Paper trade first to validate

---

**Built with ❤️ for Indian Options Traders**

*Last Updated: April 2026*
