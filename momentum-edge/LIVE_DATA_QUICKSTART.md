# Live Data Connection — Quick Start (15 minutes)

Follow these 4 steps to connect real Zerodha market data.

---

## Step 1: Get Your Credentials (5 min)

📖 **Follow:** [`ZERODHA_TOKEN_GUIDE.md`](./ZERODHA_TOKEN_GUIDE.md)

By end of this step, you should have:
```
API Key:       abc123def456xyz...
Access Token:  very_long_token_string_here
```

---

## Step 2: Create `.env.local` (1 min)

Copy the template:
```bash
cp .env.example .env.local
```

Edit `.env.local`:
```bash
VITE_KITE_API_KEY=abc123def456xyz...
VITE_KITE_ACCESS_TOKEN=very_long_token_string_here
VITE_USE_REAL_DATA=false
```

⚠️ **Don't commit `.env.local`** — it's in `.gitignore`

---

## Step 3: Install Kite Package (1 min)

```bash
npm install kiteconnect
```

Done! The code is already wired up.

---

## Step 4: Test It (2 min)

### Test with Simulator First
```bash
npm run dev
# Navigate to http://localhost:5173
```

Should see: **"Simulated Data"** badge in top navbar ✅

### Switch to Live Data
Edit `.env.local`:
```
VITE_USE_REAL_DATA=true
```

**Refresh browser** (Ctrl+Shift+R)

Should see: **"Live Data"** badge 🟢

Check browser console (F12):
```
✅ Kite WebSocket connected
✅ Subscribed to NIFTY, BANKNIFTY, FINNIFTY
```

---

## 🎉 You're Connected!

The system now fetches **real 5-minute candles** from Zerodha's live market feed.

---

## What's Happening Behind the Scenes

1. **kiteConnect.js** — Connects to Zerodha WebSocket
2. **useMarketData.js** — Swaps `CandleSimulator.next()` with real ticks
3. **strategyEngine.js** — Detects signals on real data (same logic as simulator)
4. **BestTradeCard** — Shows real live setups

All data flows through the **same pipeline**. Only the data source changed. ✅

---

## ⚠️ Important Notes

### Token Expires in 24 Hours
Access tokens regenerate daily:
1. Go to console.zerodha.in → **Settings** → **API Tokens**
2. Click **Generate Access Token**
3. Update `.env.local`

### Market Hours Only
- Engine runs: **Monday–Friday, 09:15–15:30 IST**
- Outside hours: Prices frozen, no alerts
- See "MARKET CLOSED" badge when offline

### Never Trade on First Day
- Paper trade for **2–4 weeks minimum**
- Track every trade (entry, exit, P&L)
- Verify win rate ≥ 55% before real money

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Shows "Simulated Data" | Change `VITE_USE_REAL_DATA=true` in `.env.local`, hard refresh (Ctrl+Shift+R) |
| "Connection timeout" | Check IP whitelisting in console.zerodha.in → Settings → API Tokens |
| "401 Unauthorized" | Token expired → regenerate a new access token |
| No candles after 30 seconds | Ensure market is open (09:15–15:30 IST weekdays) |
| Console errors about KiteTicker | Verify `npm install kiteconnect` completed |

---

## Next: Paper Trading Setup

Once "Live Data" is showing:

1. **Open your Zerodha account** in another window
2. **Watch live signals** on Momentum Edge
3. **Manual trade** on Zerodha (don't auto-execute yet)
4. **Track outcome** in AlertsHistory
5. Repeat for 2–4 weeks, measure performance

When ready:
- Use **1% risk per trade max**
- **Stop losses are non-negotiable**
- **Walk away if win rate < 55%**

---

## Full Documentation

For advanced setup (OAuth token refresh, production deployment, etc.):
📖 See [`KITE_CONNECT_SETUP.md`](./KITE_CONNECT_SETUP.md)

---

**Questions?** Check the troubleshooting section above or the full setup guide. 🚀
