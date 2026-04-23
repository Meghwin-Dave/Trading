/**
 * Upstox Daily Token Generator
 * Run once each morning to get a fresh access token.
 *
 * Usage:  node server/get-token.js
 *
 * Flow:
 *   1. Reads API_KEY + API_SECRET from .env.local
 *   2. Prints the login URL → you open it in browser and log in
 *   3. Upstox redirects to localhost:3001/callback?code=XXXX
 *   4. This server exchanges the code for an access token
 *   5. Writes the new token to .env.local automatically
 */

import { createServer } from 'http'
import { readFileSync, writeFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ENV_PATH  = resolve(__dirname, '../.env.local')

// ─── Load .env.local ──────────────────────────────────────────────────────────

function loadEnv() {
  const content = readFileSync(ENV_PATH, 'utf-8')
  const env = {}
  for (const line of content.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const [key, ...rest] = trimmed.split('=')
    if (key) env[key.trim()] = rest.join('=').trim()
  }
  return env
}

function updateEnvToken(newToken) {
  let content = readFileSync(ENV_PATH, 'utf-8')
  content = content.replace(
    /^VITE_UPSTOX_ACCESS_TOKEN=.*/m,
    `VITE_UPSTOX_ACCESS_TOKEN=${newToken}`
  )
  writeFileSync(ENV_PATH, content, 'utf-8')
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const env = loadEnv()
const API_KEY    = env.VITE_UPSTOX_API_KEY
const API_SECRET = env.VITE_UPSTOX_API_SECRET

if (!API_KEY) {
  console.error('❌ VITE_UPSTOX_API_KEY not found in .env.local')
  process.exit(1)
}
if (!API_SECRET) {
  console.error('❌ VITE_UPSTOX_API_SECRET not found in .env.local')
  console.error('   Add it to .env.local:  VITE_UPSTOX_API_SECRET=your_secret_here')
  process.exit(1)
}

const REDIRECT_URI = 'http://localhost:3001/callback'
const loginUrl = `https://api.upstox.com/v2/login/authorization/dialog?response_type=code&client_id=${API_KEY}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}`

console.log('\n🔑 Upstox Daily Token Generator')
console.log('─'.repeat(50))
console.log('\n1. Open this URL in your browser:')
console.log(`\n   ${loginUrl}\n`)
console.log('2. Log in with your Upstox credentials')
console.log('3. This server will capture the token automatically\n')
console.log('─'.repeat(50))
console.log('⏳ Waiting for login...\n')

// ─── One-shot HTTP server to catch the OAuth callback ─────────────────────────

const server = createServer(async (req, res) => {
  if (!req.url?.startsWith('/callback')) {
    res.end('Waiting for Upstox callback...')
    return
  }

  const url    = new URL(req.url, 'http://localhost:3001')
  const code   = url.searchParams.get('code')
  const errMsg = url.searchParams.get('error')

  if (errMsg) {
    res.writeHead(400)
    res.end(`<h2>❌ Upstox returned error: ${errMsg}</h2>`)
    console.error('❌ Upstox returned error:', errMsg)
    server.close()
    return
  }

  if (!code) {
    res.writeHead(400)
    res.end('<h2>❌ No code in callback URL</h2>')
    server.close()
    return
  }

  console.log('✅ Got authorization code, exchanging for access token...')

  try {
    const tokenRes = await fetch('https://api.upstox.com/v2/login/authorization/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id:     API_KEY,
        client_secret: API_SECRET,
        redirect_uri:  REDIRECT_URI,
        grant_type:    'authorization_code',
      }).toString(),
    })

    const data = await tokenRes.json()

    if (!tokenRes.ok || data.error) {
      throw new Error(data.error_description || data.message || JSON.stringify(data))
    }

    const token = data.access_token
    updateEnvToken(token)

    const expiry = new Date(data.expires_in ? Date.now() + data.expires_in * 1000 : 0)
    console.log(`✅ New access token saved to .env.local`)
    console.log(`   Token: ${token.slice(0, 30)}...`)
    console.log(`   Expires: ${expiry.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`)

    res.writeHead(200, { 'Content-Type': 'text/html' })
    res.end(`
      <html><body style="font-family:sans-serif;padding:40px;background:#0a0a0a;color:#fff">
        <h2>✅ Token saved successfully!</h2>
        <p>New access token written to <code>.env.local</code></p>
        <p>You can close this tab and restart your servers.</p>
        <pre style="background:#1a1a1a;padding:16px;border-radius:8px;word-break:break-all;font-size:12px">${token}</pre>
      </body></html>
    `)

    server.close()
    console.log('\n🚀 Done! Now run:  npm run start\n')
    process.exit(0)

  } catch (err) {
    res.writeHead(500)
    res.end(`<h2>❌ Token exchange failed: ${err.message}</h2>`)
    console.error('❌ Token exchange failed:', err.message)
    server.close()
    process.exit(1)
  }
})

server.listen(3001, () => {
  console.log('🌐 Callback server listening on http://localhost:3001/callback')
})
