/**
 * Quick test: what format does Upstox v3 actually send?
 * Logs first few raw messages so we can see if it's JSON or protobuf binary.
 */
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { WebSocket } from 'ws'

const __dirname = dirname(fileURLToPath(import.meta.url))

function loadEnv() {
  const content = readFileSync(resolve(__dirname, '../.env.local'), 'utf-8')
  for (const line of content.split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const [k, ...v] = t.split('=')
    if (k) process.env[k.trim()] = v.join('=').trim()
  }
}
loadEnv()

const TOKEN = process.env.VITE_UPSTOX_ACCESS_TOKEN

async function test() {
  const authRes = await fetch('https://api.upstox.com/v3/feed/market-data-feed/authorize', {
    headers: { 'Authorization': `Bearer ${TOKEN}`, 'Accept': 'application/json', 'Api-Version': '3.0' }
  })
  const authData = await authRes.json()
  const wsUrl = authData.data.authorized_redirect_uri
  console.log('Got URL, connecting...')

  const ws = new WebSocket(wsUrl, { headers: { 'Authorization': `Bearer ${TOKEN}` } })
  ws.binaryType = 'nodebuffer'

  ws.on('open', () => {
    console.log('Connected! Subscribing with mode=ltpc...')
    ws.send(JSON.stringify({
      guid: `test-${Date.now()}`,
      method: 'sub',
      data: { mode: 'ltpc', instrumentKeys: ['NSE_INDEX|Nifty 50'] }
    }))
  })

  let count = 0
  ws.on('message', (data) => {
    count++
    console.log(`\n--- Message ${count} ---`)
    console.log('Type:', typeof data, '| Is Buffer:', Buffer.isBuffer(data))
    console.log('Length:', data.length || data.byteLength)

    // Try JSON parse
    try {
      const txt = typeof data === 'string' ? data : data.toString('utf-8')
      const json = JSON.parse(txt)
      console.log('✅ JSON:', JSON.stringify(json).slice(0, 300))
    } catch {
      console.log('❌ Not JSON — binary/protobuf')
      console.log('First 50 bytes (hex):', Buffer.from(data).slice(0, 50).toString('hex'))
      console.log('First 50 bytes (utf8):', Buffer.from(data).slice(0, 50).toString('utf8').replace(/[^\x20-\x7e]/g, '.'))
    }

    if (count >= 3) {
      ws.close()
      process.exit(0)
    }
  })

  ws.on('error', e => { console.error('Error:', e.message); process.exit(1) })
  setTimeout(() => { console.log('Timeout, no messages'); process.exit(0) }, 15000)
}

test().catch(console.error)
