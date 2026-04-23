# Momentum Edge - Adaptive Intraday Trading Engine

**Real-time options trading with live market data, adaptive confidence scoring, and performance learning.**

## 🚀 Quick Start

### 1. Get Upstox Credentials (FREE)
- Visit: https://upstox.com/open-demat-account
- Sign up (free, no minimum balance required)
- Go to Settings → API Tokens
- Create new token and copy:
  - **API Key** (UUID format)
  - **Access Token** (JWT format, valid ~3 hours)

### 2. Add Credentials
Edit `.env.local`:
```bash
VITE_USE_REAL_DATA=true
VITE_DATA_SOURCE=upstox
VITE_UPSTOX_API_KEY=your_api_key_here
VITE_UPSTOX_ACCESS_TOKEN=your_access_token_here
```

### 3. Run the App
```bash
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### 4. Check Diagnostics Panel
When the app loads, you'll see a green **🔧 Diagnostics** section at the top:
- ✅ Credentials loaded
- ✅ Token valid and not expired
- ✅ Authorization endpoint responding
- ✅ WebSocket connection successful

If any test fails, read the error message and follow the troubleshooting guide below.

---

## ⚠️ Troubleshooting

### "Token EXPIRED" in Diagnostics
**Problem**: Access token is older than 3 hours.  
**Solution**:
1. Go to https://upstox.com/account/settings/api
2. Click **Revoke** on the old token
3. Click **Generate New Token**
4. Copy the new token to `.env.local`
5. Refresh the browser (Ctrl+F5)

### "Authorization Endpoint: Failed" or "Error"
**Problem**: Upstox API rejected the request.  
**Solution**:
1. Check the error message in the Diagnostics panel
2. Verify credentials are exactly correct (copy-paste from Upstox)
3. If error contains "UDAPI", your token/key is invalid → regenerate
4. Check browser console (F12 → Console tab) for full error details

### "WebSocket Connection: Timeout"
**Problem**: Connection established but no data received.  
**Solution**:
1. This might be a temporary network issue → try refreshing (F5)
2. Check if market is currently open (9:15 AM - 3:30 PM IST, weekdays)
3. Try different network (if on corporate VPN, connect to home WiFi)
4. If timeout persists, use simulator mode:
   ```bash
   VITE_USE_REAL_DATA=false
   ```

### Browser Console Shows Errors
**Action**: Open **F12 → Console** to see detailed logs.

Common issues:
- **404 errors on `/v3/market/quotes`**: This is normal, REST fallback doesn't work for all plans. WebSocket should work.
- **CORS errors**: Shouldn't happen (Upstox allows cross-origin requests)
- **WebSocket close code 1006**: Network issue, try refreshing

---

## 📊 Dashboard Overview

### Controls Panel (Top)
- **Symbol Selector**: Choose NIFTY, BANKNIFTY, or FINNIFTY
- **Intraday Mode**: Toggle between 5-min and daily analysis
- **Alerts**: Enable/disable audio beeps on new setups
- **Run Scan**: Manual scan (simulator only)

### Market Overview
Live prices and RSI for selected symbols.

### Best Trade Card
Shows the highest-confidence trade setup:
- **Symbol & Direction** (CALL/PUT)
- **Base Confidence**: Strategy confidence (0-100)
- **Adjusted Confidence**: After learning adjustments
- **Trade Plan**: Entry, Stop Loss, Target prices
- **Reasoning**: Why this setup was selected
- **Status**: PENDING / LIVE / CLOSED

### Analysis Panel
Multi-timeframe analysis (5m, 15m, 1h):
- RSI, MACD, Volume
- Trend direction
- Momentum signals

### Live Chart
TradingView Lightweight Charts:
- Candlestick chart (last 50 candles)
- VWAP (golden line)
- Entry/SL/Target zones (when trade active)

### Performance Dashboard
Trading performance metrics:
- **Win Rate %**: Percentage of profitable trades
- **Total P&L**: Sum of all trade profits/losses
- **Session Performance**: Morning/Midday/Closing win rates
- **Setup Performance**: Win rate by pattern type
- **Recent Trades**: Mark trades WIN/LOSS/BREAKEVEN to feed learning system

### Alerts History
Recent trade suggestions (last 20).

---

## 🧠 How The Learning System Works

### Confidence Scoring Formula
```
Adjusted Confidence = Base Score + Pattern Adjustments - Risk Penalties

Pattern Adjustments:
  + (Pattern Win Rate - 50%) × 0.3
  
Risk Penalties:
  - (Recent Loss Streak × 5)
```

Example:
- Base score: 70
- Pattern win rate: 75% → +7.5 adjustment
- Lost last 2 trades → -10 penalty
- **Final: 67.5**

### Automatic Trade Rejection
Trades are automatically rejected (confidence → 0%) if:
- Last 3 consecutive trades on this pattern were losses
- Pattern win rate < 50% (losing pattern)
- Low volatility + low volume (bad market conditions)

### Learning from Outcomes
1. **Mark Trade Outcome** in Performance Dashboard
   - Click WIN / LOSS / BREAKEVEN button
2. **System Updates**:
   - Pattern win rates recalculate
   - Future trades on this pattern get adjusted confidence
   - Loss streaks are tracked and penalties applied

---

## 🔧 Environment Variables

```bash
# Required: Choose data source
VITE_USE_REAL_DATA=true              # true = live, false = simulator
VITE_DATA_SOURCE=upstox              # 'upstox' (recommended), 'kite', or 'yahoo'

# Upstox (Free, recommended)
VITE_UPSTOX_API_KEY=your_api_key
VITE_UPSTOX_ACCESS_TOKEN=your_token  # Expires in ~3 hours, regenerate if needed

# Zerodha Kite (Alternative)
VITE_KITE_API_KEY=your_key
VITE_KITE_ACCESS_TOKEN=your_token
```

---

## 📈 Strategy Parameters

All strategy logic is in `src/utils/strategyEngine.js`:

- **RSI Thresholds**: Overbought (>70), Oversold (<30)
- **Entry Distance**: How far entry can be from current price
- **Stop Loss**: Distance in points from entry
- **Target**: Profit target in points
- **Candle Count**: Minimum candles for analysis (20)
- **Volume Confirmation**: Minimum volume threshold

Modify these to match your trading style.

---

## 🛡️ Risk Disclaimer

**⚠️ NOT FINANCIAL ADVICE**

This system is for educational purposes only:
- Past performance ≠ future results
- Market conditions change constantly
- Always trade with risk management (stop losses, position sizing)
- Use simulator mode (VITE_USE_REAL_DATA=false) to practice first
- Never trade with money you can't afford to lose
- Always do your own research and analysis

---

## 📱 Supported Markets

- **NIFTY** (NSE Index)
- **BANKNIFTY** (Bank Sector Index)
- **FINNIFTY** (Financial Sector Index)

Market Hours (IST):
- **Open**: 9:15 AM
- **Close**: 3:30 PM
- **Trading Days**: Monday - Friday
- **Holidays**: Indian market holidays

---

## 🚀 Features

✅ Real-time WebSocket data from Upstox  
✅ Automatic 5-minute candle aggregation  
✅ Multi-timeframe analysis (5m, 15m, 1h, daily)  
✅ Adaptive confidence scoring  
✅ Pattern-based learning system  
✅ Trade outcome tracking  
✅ Professional chart visualization  
✅ Performance analytics dashboard  
✅ Automatic trade rejection on losing patterns  
✅ Loss streak penalty system  
✅ Responsive dark-mode UI  

---

## 🛠️ Development

### Project Structure
```
src/
├── components/        # React UI components
├── hooks/            # React hooks (useMarketData)
├── utils/            # Business logic
│   ├── upstoxConnect.js      # WebSocket data feed
│   ├── upstoxAuto.js         # Fallback logic
│   ├── strategyEngine.js     # Trade analysis
│   ├── adaptiveEngine.js     # Learning system
│   └── ...
├── data/             # Static data (symbols)
├── App.jsx           # Main component
└── main.jsx          # Entry point
```

### Key Files

**`src/utils/upstoxConnect.js`**  
WebSocket connection to Upstox v3 API. Handles:
- Authorization via /v3/feed/market-data-feed/authorize
- WebSocket connection and subscription
- Tick data processing
- 5-minute candle aggregation

**`src/utils/strategyEngine.js`**  
Pure function strategy analysis:
- RSI analysis (overbought/oversold detection)
- Entry/SL/target calculation
- Multi-timeframe alignment
- Pattern identification

**`src/utils/adaptiveEngine.js`**  
Learning system:
- Trade log persistence (localStorage)
- Win rate calculations
- Confidence adjustment
- Trade rejection logic

**`src/hooks/useMarketData.js`**  
Main orchestrator:
- Connects to data source
- Runs strategy engine every 5 seconds
- Updates market data state
- Integrates learning system
- Fires alerts on new setups

---

## 🤝 Support

For Upstox API issues:
- Check Upstox API docs: https://upstox.com/api-v3
- Verify token hasn't expired (valid ~3 hours)
- Check browser console (F12) for error details

For strategy questions:
- Review `src/utils/strategyEngine.js`
- Check `/data/mockData.js` for market symbols
- Adjust parameters in strategy files

---

## 📝 License

MIT - Feel free to use, modify, and distribute.

---

**Last Updated**: April 2024  
**Version**: 1.0.0  
**Status**: ✅ Production Ready
