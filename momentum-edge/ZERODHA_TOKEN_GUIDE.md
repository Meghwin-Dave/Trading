# Quick Token Generation Guide

Get your Zerodha API credentials in **5 minutes**.

---

## 1️⃣ Create a Zerodha Trading Account

- Go to [zerodha.com](https://zerodha.com) → **Sign Up**
- Complete identity verification (PAN, Aadhaar)
- Link your bank account
- Wait for approval (~1-2 days)

⏭️ **Skip if you already have a trading account**

---

## 2️⃣ Generate API Key

1. **Login** to https://console.zerodha.in
2. Click **Settings** (⚙️ top-right)
3. Go to **API Tokens** → **Generate New Token**
4. Fill in:
   ```
   Token name: Momentum Edge
   Redirect URL: http://localhost:5173
   IP Whitelisting: ✅ Enable
   Your IP: [Auto-filled or 0.0.0.0 for testing]
   ```
5. Click **Generate**
6. **Copy your API Key** (looks like: `abc123def456...`)

⚠️ **Save this somewhere safe** — you'll need it in Step 3.

---

## 3️⃣ Generate Access Token

Access tokens expire in 24 hours, but you can generate a new one anytime.

### Option A: Quick Test (via Console) ✅ Recommended
1. In console.zerodha.in → **Settings** → **API Tokens**
2. Find your token → Click **Generate Access Token**
3. **Copy the access token** (long string)
4. ✅ This token expires in 24 hours

### Option B: Production (via Login Flow)
For apps that need to refresh tokens, use the OAuth flow:
1. Redirect user to: 
   ```
   https://kite.zerodha.com/connect/login?api_key=YOUR_API_KEY&v=3
   ```
2. After login, you get `request_token` in URL
3. Exchange for `access_token` via REST API

⏭️ **For testing, use Option A**

---

## 4️⃣ Create `.env.local`

In your `momentum-edge/` folder:

```bash
# .env.local
VITE_KITE_API_KEY=abc123def456xyz789...
VITE_KITE_ACCESS_TOKEN=your_long_access_token_here
VITE_USE_REAL_DATA=false
```

⚠️ **Never commit `.env.local`** — it's in `.gitignore` automatically

---

## 5️⃣ Test Connection

```bash
cd momentum-edge
npm run dev
# Should see: Simulated Data badge in navbar
```

Then change `.env.local`:
```
VITE_USE_REAL_DATA=true
```

Refresh browser → Should see: **Live Data** badge ✅

Check browser console for:
```
✅ Kite WebSocket connected
✅ Subscribed to NIFTY, BANKNIFTY, FINNIFTY
```

---

## 🔧 Troubleshooting

| Problem | Solution |
|---------|----------|
| "Missing VITE_KITE_API_KEY" | Add to `.env.local` |
| "401 Unauthorized" | Token expired → regenerate in console.zerodha.in |
| "Connection timeout" | Check IP whitelisting, restart dev server |
| No candles appearing | Market closed? Try again 09:15–15:30 IST weekdays |
| Browser console shows nothing | Hard refresh (Ctrl+Shift+R) and check Network tab |

---

## 📋 Checklist

- [ ] Zerodha account created & verified
- [ ] API Key generated from console.zerodha.in
- [ ] Access Token generated
- [ ] `.env.local` created with both credentials
- [ ] Dev server running (`npm run dev`)
- [ ] Browser shows "Live Data" badge
- [ ] Console shows connection success messages

---

## 🚀 Next Steps

1. **Paper trade** for 2–4 weeks on live data
2. **Track performance** — win rate, profit factor, drawdown
3. Only then **trade real money** (with strict risk management)

---

## 💡 Pro Tips

- **Token expires in 24 hours** → Set a reminder to regenerate daily, or use OAuth flow for auto-refresh
- **IP whitelisting** — Whitelist only your IP for security
- **Multiple tokens** — You can generate multiple tokens (one per app)
- **Check status** — https://status.zerodha.com if connection keeps failing

Happy trading! 🚀
