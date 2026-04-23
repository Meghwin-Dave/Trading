/**
 * Debug Upstox v3 API endpoints
 * Tests which endpoints work and what the actual errors are
 */

const API_KEY = '7f4fa9b8-c05c-41d8-99ea-8062626fd96d'
const ACCESS_TOKEN = 'eyJ0eXAiOiJKV1QiLCJrZXlfaWQiOiJza192MS4wIiwiYWxnIjoiSFMyNTYifQ.eyJzdWIiOiI1S0NXWUIiLCJqdGkiOiI2OWU5OTc1ZDc1NGJkYjFhZTk4M2YzNDciLCJpc011bHRpQ2xpZW50IjpmYWxzZSwiaXNQbHVzUGxhbiI6ZmFsc2UsImlhdCI6MTc3Njk2NjMxNywiaXNzIjoidWRhcGktZ2F0ZXdheS1zZXJ2aWNlIiwiZXhwIjoxNzc2OTgxNjAwfQ.6OwJf9G2J4RyyAFVogP-s-0mWjHPbytZybdjrsQVzdM'

const endpoints = [
  // Try different REST endpoints
  { name: 'v3/market/quotes (current)', url: 'https://api.upstox.com/v3/market/quotes?instrument_key=NSE_INDEX|Nifty 50' },
  { name: 'v3/market/quotes/ (trailing slash)', url: 'https://api.upstox.com/v3/market/quotes/?instrument_key=NSE_INDEX|Nifty 50' },
  { name: 'v2/quote (legacy)', url: 'https://api.upstox.com/v2/quote/?mode=full&exchange_tokens=NSE_INDEX|256265' },
  { name: 'v3/live/full (stream)', url: 'https://api.upstox.com/v3/live/full?mode=full&instrument_keys=NSE_INDEX|Nifty 50' },
  { name: 'v3/market/ohlc', url: 'https://api.upstox.com/v3/market/ohlc?instrument_key=NSE_INDEX|Nifty 50&interval=5minute' },
]

async function testEndpoint(endpoint) {
  try {
    console.log(`\n🔍 Testing: ${endpoint.name}`)
    console.log(`   URL: ${endpoint.url}`)

    const response = await fetch(endpoint.url, {
      headers: {
        'Authorization': `Bearer ${ACCESS_TOKEN}`,
        'Accept': 'application/json',
      }
    })

    console.log(`   Status: ${response.status} ${response.statusText}`)

    const text = await response.text()
    try {
      const json = JSON.parse(text)
      console.log(`   Response:`, JSON.stringify(json, null, 2).slice(0, 500))
    } catch {
      console.log(`   Response (raw):`, text.slice(0, 200))
    }
  } catch (err) {
    console.log(`   ❌ Error: ${err.message}`)
  }
}

async function main() {
  console.log('🚀 Upstox v3 API Debug')
  console.log(`Token expires: 1776981600 (Apr 21, 2026)`)
  console.log(`Current time: ${Math.floor(Date.now() / 1000)}`)

  for (const endpoint of endpoints) {
    await testEndpoint(endpoint)
    await new Promise(r => setTimeout(r, 500)) // Rate limit
  }
}

main()
