# 🚀 Momentum Edge - Startup Guide

## What I Just Did

I've added comprehensive debugging and diagnostics to help identify and fix the Upstox connection issue:

### 1. **Diagnostics Panel** 
Added a new green diagnostic panel at the top of the app that tests your Upstox connection in 3 steps:
- ✅ **Credentials Check**: Verifies API Key & Token loaded
- ✅ **Token Expiry**: Shows when token expires and if it's still valid
- ✅ **Authorization Endpoint**: Tests if Upstox API accepts your credentials
- ✅ **WebSocket Connection**: Tests if WebSocket can connect to receive data

### 2. **Enhanced Error Logging**
Improved error messages in the browser console (F12) so you can see exactly what's failing and why.

### 3. **Updated README.md**
Complete troubleshooting guide with solutions for common issues.

---

## ⚡ How to Run

### Step 1: Start the App
```bash
cd D:/Trading/momentum-edge
npm run dev
```

You should see:
```
VITE v8.0.9  ready in XXX ms

➜  Local:   http://localhost:5173/
```

### Step 2: Open in Browser
Go to **http://localhost:5173** in your browser.

### Step 3: Check Diagnostics Panel
You'll see the **🔧 Upstox Diagnostics** panel at the top showing 4 test results:

#### Scenario A: All Tests Pass ✅
```
1. Credentials: ✅ Token Valid
2. Authorization Endpoint: ✅ Success
3. WebSocket Connection: ✅ Connected
```
**Solution**: Everything is working! The system should start receiving live data and showing trade suggestions.

#### Scenario B: Token Expired ❌
```
1. Credentials: ❌ Token EXPIRED
   Expires: [date in the past]
```
**Solution**: Token is too old (> 3 hours old). Follow these steps:
1. Go to https://upstox.com/account/settings/api
2. Click **Revoke** on your token
3. Click **Generate New Token**
4. Copy the new token
5. Paste into `.env.local`:
   ```bash
   VITE_UPSTOX_ACCESS_TOKEN=paste_new_token_here
   ```
6. Refresh the browser (Ctrl+F5)

#### Scenario C: Authorization Failed ❌
```
2. Authorization Endpoint: ❌ Failed
   Response: {...error details...}
```
**Solution**: 
1. Check error message in the diagnostics panel
2. Verify credentials are **exactly correct** (copy-paste from Upstox)
3. If error says "UDAPI1087" → your token/key is invalid → regenerate (see Scenario B)
4. Open browser console (F12) and check for full error details

#### Scenario D: WebSocket Timeout ⏱️
```
3. WebSocket Connection: ⏱️ Timeout
```
**Solution**: 
1. Try refreshing the page (F5)
2. Check if market is open (9:15 AM - 3:30 PM IST, weekdays)
3. Try switching networks (if on VPN, try without)
4. Check browser console for network errors
5. If still timing out, you may be on a restricted plan - contact Upstox support

---

## 🔍 Detailed Debugging

### Open Browser Console (F12)
You'll see detailed logs like:

```
🚀 MOMENTUM EDGE Starting...
═══════════════════════════════════════════════════════════════

📊 Configuration:
   Data Mode: 🔴 LIVE
   Data Source: UPSTOX
   Upstox: ✅ Credentials loaded
   API Key: 7f4fa9b8-c05c...
   Token: eyJ0eXAiOiJKV1Q...

🔌 Initializing Upstox WebSocket (v3 API)...
   API Key: 7f4fa9b8...
   Token expires: 04/23/2024, 3:20:00 PM

📡 Getting authorized WebSocket URL from /v3/feed/market-data-feed/authorize...
   Authorization response status: 200
   ✅ Got authorized WebSocket URL
   URL: wss://wsfeeder-api.upstox.com/market-data...

📡 Connecting to WebSocket URL...
✅ Upstox WebSocket connected (TCP connection established)
📡 Sending subscription for 3 instruments...
   Instruments: NSE_INDEX|Nifty 50, NSE_INDEX|Nifty Bank, NSE_INDEX|Nifty Fin Service
✅ Subscription sent, waiting for data...
📊 Received tick #1
📊 Received tick #100
```

### Expected Behavior After Connection
1. **First 10 seconds**: System connects and subscribes to instruments
2. **Then**: Starts receiving ticks (individual price updates)
3. **Every 5 seconds**: Engine runs and checks for trade setups
4. **When setup found**: 
   - Trade card updates with details
   - Alert beeps (if enabled)
   - Trade appears in alerts history

### If Connection Fails
Check console for these error messages:

| Error | Meaning |
|-------|---------|
| `UDAPI1087` | Invalid credentials (token/key) |
| `Authorization failed: 401` | Token expired or invalid |
| `WebSocket connection timeout (10s)` | Can't reach WebSocket server (network issue) |
| `404 Not Found` on `/v3/market/quotes` | REST fallback (less critical, WebSocket should work) |

---

## 🎯 Next Steps After Diagnostics Pass

Once diagnostics show all ✅:

1. **Market Data Should Flow**
   - Market Overview shows live prices
   - Chart updates with new candles every 5 minutes
   - Best Trade Card shows recommended setups

2. **Check Trade Suggestions**
   - Wait for a setup that matches your criteria (usually appears within 5-10 minutes during market hours)
   - When found: alert beeps, "Best Trade Card" highlights the setup

3. **Track Performance**
   - In the "Performance Dashboard" section, mark each trade WIN/LOSS/BREAKEVEN
   - System learns from your outcomes and adjusts future suggestions
   - Win rates update automatically

4. **Customize Parameters**
   - Edit `src/utils/strategyEngine.js` to adjust trade criteria
   - Modify entry distances, stop losses, profit targets
   - Add your own analysis indicators

---

## ⚠️ Common Issues

| Issue | Check |
|-------|-------|
| App won't start | Run `npm install` first |
| Console shows red errors | Check `.env.local` credentials are set |
| Diagnostics say "Credentials not loaded" | Restart dev server after adding `.env.local` |
| WebSocket connects but then times out | Token might be expiring - regenerate |
| No price data showing | Market might be closed (9:15 AM - 3:30 PM IST only) |
| Chart is empty | Wait 5 minutes for first candle, or check if data is flowing in console |

---

## 📞 Need Help?

### Check These First
1. **Is market open?** 9:15 AM - 3:30 PM IST, Monday-Friday
2. **Is token valid?** Check Diagnostics Panel token expiry
3. **Are credentials correct?** Copy-paste from https://upstox.com/account/settings/api
4. **Browser console clear?** No red errors? (warnings are OK)

### Open Browser Console
Press **F12** → click **Console** tab → look for any red errors or warnings.

### Most Common Fix
**Token Expired**: Go to https://upstox.com/account/settings/api, regenerate token, update `.env.local`, refresh browser.

---

## ✅ Success Checklist

- [ ] App running at http://localhost:5173
- [ ] Diagnostics panel shows all tests passing
- [ ] Browser console shows no red errors
- [ ] Market Overview shows live prices
- [ ] Best Trade Card updates with new setups
- [ ] Chart displays candlesticks
- [ ] Alerts beep when new setup found
- [ ] Trade outcomes can be marked in Performance Dashboard

Once all ✅, your system is ready for live trading!

---

**Last Updated**: April 23, 2024
