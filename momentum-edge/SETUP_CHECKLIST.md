# Live Data Setup Checklist ✅

Complete these steps to connect Momentum Edge to live Zerodha data.

---

## Phase 1: Zerodha Account & API Keys (15 minutes)

- [ ] **1.1** Zerodha trading account created (zerodha.com)
  - Need: PAN, Aadhaar, Bank account
  - Time: 1-2 days for approval

- [ ] **1.2** Login to console.zerodha.in
  - Account verified ✅
  - Can see "Settings" option

- [ ] **1.3** Generate API Key
  - Go to: Settings → API Tokens → Generate New Token
  - Token name: `Momentum Edge`
  - Redirect URL: `http://localhost:5173`
  - IP Whitelisting: ✅ Enabled
  - **SAVE:** API Key (32-character string)

- [ ] **1.4** Generate Access Token
  - Go to: Settings → API Tokens → Your Token → Generate Access Token
  - **SAVE:** Access Token (long string)
  - ⏰ Valid for: 24 hours (can regenerate daily)

---

## Phase 2: Code Setup (5 minutes)

- [ ] **2.1** Copy environment template
  ```bash
  cp .env.example .env.local
  ```

- [ ] **2.2** Edit `.env.local` with your credentials
  ```bash
  VITE_KITE_API_KEY=YOUR_API_KEY_FROM_STEP_1.3
  VITE_KITE_ACCESS_TOKEN=YOUR_TOKEN_FROM_STEP_1.4
  VITE_USE_REAL_DATA=false
  ```
  - **Don't commit** `.env.local` to git
  - ✅ Already in `.gitignore`

- [ ] **2.3** Install Kite package
  ```bash
  npm install kiteconnect
  ```
  - Check: `node_modules/kiteconnect/` exists

- [ ] **2.4** Verify file structure
  - ✅ `src/utils/kiteConnect.js` exists
  - ✅ `src/components/ConnectionStatus.jsx` exists
  - ✅ `src/hooks/useMarketData.js` updated

---

## Phase 3: Testing (5 minutes)

### Test 1: Simulator Mode (Verify UI Works)

- [ ] **3.1** Start dev server
  ```bash
  npm run dev
  # Should see: http://localhost:5173
  ```

- [ ] **3.2** Check navbar
  - Look for badge: **"Simulated Data"** (blue) ✅
  - Market status: "MARKET OPEN" or "MARKET CLOSED"
  - Time display: Shows current IST time

- [ ] **3.3** Open browser DevTools (F12)
  - Console tab: Look for any **red errors** ❌
  - Network tab: Should show requests to localhost:5173 only
  - ✅ No CORS errors about Kite

### Test 2: Live Data Mode (Connect to Kite)

- [ ] **3.4** Switch to live data
  - Edit `.env.local`:
    ```
    VITE_USE_REAL_DATA=true
    ```
  - **Hard refresh browser:** Ctrl+Shift+R (or Cmd+Shift+R on Mac)

- [ ] **3.5** Check connection
  - Look for navbar badge: **"Live Data"** (green) ✅ OR **"Disconnected"** (red) ❌
  - Check browser console for:
    ```
    ✅ Kite WebSocket connected
    ✅ Subscribed to NIFTY, BANKNIFTY, FINNIFTY
    ```

- [ ] **3.6** Verify real prices (if market hours)
  - If **09:15–15:30 IST, Mon-Fri**: 
    - Market Overview cards should update every 5 seconds
    - Prices should be realistic (NIFTY ~22500, BANKNIFTY ~48000)
  - If **outside market hours**:
    - Prices frozen
    - "MARKET CLOSED" badge shows
    - No new setups firing

---

## Phase 4: Verification (10 minutes)

### Connection Check
- [ ] **4.1** Connection status
  - Navbar shows "Live Data" (green) ✅
  - No console errors about authentication ✅
  - Subscribed message shows in console ✅

### Data Flow Check
- [ ] **4.2** Candles arriving
  - If **market hours**: BestTradeCard updates every 5-10 seconds
  - Market Overview cards show live prices ✅
  - Multi-TF Analysis panel updates ✅

### Strategy Check
- [ ] **4.3** Signals firing (if market hours)
  - When a setup forms: beep sound 🔊
  - AlertsHistory row added with timestamp ✅
  - BestTradeCard shows new setup ✅
  - Confidence ≥ 60% required for display ✅

### Error Handling
- [ ] **4.4** Graceful degradation
  - If token expires: Show "Disconnected" badge ✅
  - If market closed: Prices frozen, no alerts ✅
  - If WebSocket drops: Auto-reconnect attempt ✅

---

## Phase 5: Paper Trading (Optional - 2-4 weeks)

Once live data is working:

- [ ] **5.1** Start paper trading
  - Open Zerodha in another window
  - Watch for setups on Momentum Edge
  - Manual trade the suggestion in Zerodha (paper account)
  - Don't use real money yet!

- [ ] **5.2** Track every trade
  - Entry price
  - Exit price
  - Profit/Loss
  - Timestamp
  - Why it traded (which signals?)

- [ ] **5.3** Measure metrics
  - **Win rate**: % of trades profitable (target: ≥55%)
  - **Profit factor**: Avg win / Avg loss (target: ≥1.5)
  - **Max drawdown**: Biggest loss streak (expect: 10–20%)

- [ ] **5.4** Go live only if:
  - ✅ Win rate ≥ 55%
  - ✅ Profit factor ≥ 1.5
  - ✅ You're comfortable with 2-4 week results
  - ✅ Risk management: 1% per trade, non-negotiable SL

---

## Phase 6: Troubleshooting

If something doesn't work:

| Symptom | Fix | Verify |
|---------|-----|--------|
| "Simulated Data" shows instead of "Live Data" | Check `.env.local`: `VITE_USE_REAL_DATA=true` | Hard refresh (Ctrl+Shift+R) |
| "Disconnected" badge | Token expired → Regenerate in console.zerodha.in | Copy new token to `.env.local` |
| Console error: "401 Unauthorized" | Access token invalid | Regenerate fresh access token |
| Console error: "Missing API KEY" | `.env.local` not found or empty | `cp .env.example .env.local` and fill in |
| Connection timeout (10s) | IP whitelisting issue | Check console.zerodha.in → Settings → API Tokens → IP whitelist |
| No prices updating | Market might be closed (outside 09:15–15:30 IST) | Try again during market hours weekdays |
| Console errors about KiteTicker | `npm install kiteconnect` not run | Run: `npm install kiteconnect` |
| WebSocket connects then disconnects | Server might be overloaded | Restart dev server, try again |

---

## Quick Reference Commands

```bash
# Install dependencies
npm install
npm install kiteconnect

# Start dev server (simulator)
VITE_USE_REAL_DATA=false npm run dev

# Start dev server (live data)
VITE_USE_REAL_DATA=true npm run dev

# Or use .env.local and just:
npm run dev
# (respects .env.local setting)

# Build for production
npm run build

# Check for errors in code
npm run lint
```

---

## Files Created

| File | Purpose |
|------|---------|
| `src/utils/kiteConnect.js` | Zerodha WebSocket connection, tick aggregation |
| `src/components/ConnectionStatus.jsx` | UI badge showing "Live Data" or "Simulated Data" |
| `KITE_CONNECT_SETUP.md` | Complete technical documentation |
| `ZERODHA_TOKEN_GUIDE.md` | Step-by-step token generation |
| `LIVE_DATA_QUICKSTART.md` | Quick 15-minute start guide |
| `DATA_SOURCES.md` | Architecture & comparison of data sources |
| `.env.example` | Template for credentials |

---

## Safety Checklist (Before Real Money)

- [ ] 2–4 weeks paper trading completed
- [ ] Win rate documented ≥ 55%
- [ ] All trades logged with entry/exit/reason
- [ ] Stop loss strategy tested & working
- [ ] Position size = 1% risk per trade
- [ ] Reviewed [`LIVE_DATA_QUICKSTART.md`](./LIVE_DATA_QUICKSTART.md)
- [ ] Understand market hours gate (09:15–15:30 IST only)
- [ ] Know how to regenerate token daily
- [ ] Told someone you're trading (accountability)

---

## ✅ All Done!

Once you check all boxes, you're ready:

1. **Learning phase** ✅ (simulator)
2. **Testing phase** ✅ (live data connection)
3. **Paper trading** ✅ (2-4 weeks)
4. **Live trading** (if phase 3 results good)

Good luck! 🚀

---

## Still Stuck?

1. Check the **Troubleshooting** section above
2. Read [`LIVE_DATA_QUICKSTART.md`](./LIVE_DATA_QUICKSTART.md)
3. Check browser **Console** (F12) for error messages
4. Verify `.env.local` credentials are correct
5. Try restarting dev server: `npm run dev`

If still blocked:
- Check Zerodha server status: https://status.zerodha.com
- Verify trading account is active
- Try regenerating API key from scratch
