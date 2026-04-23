/**
 * Test protobuf decoding of live Upstox v3 messages
 */
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { WebSocket } from 'ws'
import protobuf from 'protobufjs'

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

const root = await protobuf.load(resolve(__dirname, 'market_data.proto'))
const FeedResponse = root.lookupType('com.upstox.marketdatafeeder.rpc.proto.FeedResponse')
console.log('✅ Schema loaded')

const authRes = await fetch('https://api.upstox.com/v3/feed/market-data-feed/authorize', {
  headers: { 'Authorization': `Bearer ${TOKEN}`, 'Accept': 'application/json', 'Api-Version': '3.0' }
})
const authData = await authRes.json()
const ws = new WebSocket(authData.data.authorized_redirect_uri, {
  headers: { 'Authorization': `Bearer ${TOKEN}` }
})
ws.binaryType = 'nodebuffer'

ws.on('open', () => {
  // Try ltpc mode with json format flag
  ws.send(JSON.stringify({
    guid: `test-${Date.now()}`,
    method: 'sub',
    data: {
      mode: 'ltpc',
      instrumentKeys: ['NSE_INDEX|Nifty 50', 'NSE_INDEX|Nifty Bank'],
      format: 'json'
    }
  }))
})

let count = 0
ws.on('message', (data) => {
  const buf = Buffer.from(data)
  console.log(`\nFrame: ${buf.length} bytes | hex: ${buf.slice(0, 30).toString('hex')}`)

  // Try JSON first
  try {
    const txt = buf.toString('utf-8')
    const msg = JSON.parse(txt)
    console.log('✅ JSON:', JSON.stringify(msg, null, 2).slice(0, 1000))
    count++
  } catch {
    // Try protobuf
    try {
      const raw = FeedResponse.decode(buf)
      console.log('Protobuf type:', raw.type, '| feeds keys:', Object.keys(raw.feeds || {}))
      console.log('feeds raw:', JSON.stringify(raw.feeds).slice(0, 500))
    } catch (e2) {
      console.log('Both failed:', e2.message)
    }
  }
  if (count >= 3) { ws.close(); process.exit(0) }
})

ws.on('error', e => { console.error('Error:', e.message); process.exit(1) })
setTimeout(() => { console.log('Done (timeout)'); process.exit(0) }, 20000)
