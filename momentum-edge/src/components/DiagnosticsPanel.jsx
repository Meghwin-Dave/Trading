/**
 * Diagnostics Panel
 * Tests Upstox connection and shows detailed error information
 */

import { useState, useEffect } from 'react'

export function DiagnosticsPanel() {
  const API_KEY = import.meta.env.VITE_UPSTOX_API_KEY
  const ACCESS_TOKEN = import.meta.env.VITE_UPSTOX_ACCESS_TOKEN

  const [testResults, setTestResults] = useState({
    credentialsLoaded: false,
    tokenExpiry: null,
    authorizationEndpoint: { status: 'pending', response: null, error: null },
    websocketConnection: { status: 'pending', url: null, error: null },
  })

  useEffect(() => {
    runDiagnostics()
  }, [])

  const parseJWT = (token) => {
    try {
      const parts = token.split('.')
      const decoded = JSON.parse(atob(parts[1]))
      return decoded
    } catch (e) {
      return null
    }
  }

  const runDiagnostics = async () => {
    const results = { ...testResults }

    // Check 1: Credentials loaded
    if (API_KEY && ACCESS_TOKEN) {
      results.credentialsLoaded = true
      const decoded = parseJWT(ACCESS_TOKEN)
      if (decoded?.exp) {
        const expDate = new Date(decoded.exp * 1000)
        results.tokenExpiry = {
          timestamp: decoded.exp,
          expireDate: expDate.toLocaleString(),
          isExpired: expDate < new Date(),
          minutesRemaining: Math.round((decoded.exp * 1000 - Date.now()) / 60000),
        }
      }
    }

    // Check 2: Authorization endpoint
    try {
      const authResponse = await fetch('https://api.upstox.com/v3/feed/market-data-feed/authorize', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${ACCESS_TOKEN}`,
          'Accept': 'application/json',
        },
      })

      results.authorizationEndpoint.status = authResponse.ok ? 'success' : 'failed'

      const authData = await authResponse.json()
      results.authorizationEndpoint.response = authData

      if (authData.data?.authorized_redirect_uri) {
        results.authorizationEndpoint.wsUrl = authData.data.authorized_redirect_uri.substring(0, 100) + '...'

        // Check 3: WebSocket connection
        try {
          const ws = new WebSocket(authData.data.authorized_redirect_uri)
          ws.binaryType = 'arraybuffer'

          let connected = false
          const timeout = setTimeout(() => {
            if (!connected) {
              ws.close()
              results.websocketConnection.status = 'timeout'
              results.websocketConnection.error = 'Connection timeout after 5 seconds'
              setTestResults({ ...results })
            }
          }, 5000)

          ws.onopen = () => {
            connected = true
            clearTimeout(timeout)
            results.websocketConnection.status = 'connected'
            ws.close()
            setTestResults({ ...results })
          }

          ws.onerror = (err) => {
            connected = true
            clearTimeout(timeout)
            results.websocketConnection.status = 'error'
            results.websocketConnection.error = err.message || 'WebSocket error'
            setTestResults({ ...results })
          }
        } catch (err) {
          results.websocketConnection.status = 'error'
          results.websocketConnection.error = err.message
        }
      }
    } catch (err) {
      results.authorizationEndpoint.status = 'error'
      results.authorizationEndpoint.error = err.message
    }

    setTestResults({ ...results })
  }

  return (
    <div className="bg-gray-900 rounded-lg p-6 mb-6 border-2 border-yellow-500">
      <h2 className="text-lg font-bold text-yellow-400 mb-4">🔧 Upstox Diagnostics - Connection Status</h2>

      {/* Quick Status Summary */}
      <div className="mb-4 p-3 bg-red-900 rounded border border-red-600">
        <div className="text-sm text-red-200">
          <strong>⚠️ Current Issue: Both WebSocket and REST API are failing</strong>
          <div className="text-xs mt-2">
            • WebSocket times out after 10 seconds
            • REST API returns 404 on /v3/market/quotes endpoint
            • No live data is being received
          </div>
        </div>
      </div>

      {/* Credentials */}
      <div className="mb-4 p-3 bg-gray-800 rounded border border-gray-600">
        <h3 className="font-semibold text-white mb-2">1. Credentials</h3>
        <div className="text-sm text-gray-300">
          <div>API Key: {API_KEY ? `${API_KEY.substring(0, 20)}...` : '❌ Not set'}</div>
          <div>Access Token: {ACCESS_TOKEN ? `${ACCESS_TOKEN.substring(0, 20)}...` : '❌ Not set'}</div>
        </div>

        {testResults.tokenExpiry && (
          <div className={`mt-2 text-sm ${testResults.tokenExpiry.isExpired ? 'text-red-400' : 'text-green-400'}`}>
            {testResults.tokenExpiry.isExpired ? '❌ Token EXPIRED' : '✅ Token Valid'}
            <div className="text-gray-400">
              Expires: {testResults.tokenExpiry.expireDate}
              {!testResults.tokenExpiry.isExpired && (
                <div>In {testResults.tokenExpiry.minutesRemaining} minutes</div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Authorization Endpoint */}
      <div className="mb-4 p-3 bg-gray-800 rounded border border-gray-600">
        <h3 className="font-semibold text-white mb-2">2. Authorization Endpoint</h3>
        <div className={`text-sm font-semibold ${
          testResults.authorizationEndpoint.status === 'success' ? 'text-green-400' :
          testResults.authorizationEndpoint.status === 'failed' ? 'text-red-400' :
          'text-gray-400'
        }`}>
          {testResults.authorizationEndpoint.status === 'pending' && '⏳ Testing...'}
          {testResults.authorizationEndpoint.status === 'success' && '✅ Success'}
          {testResults.authorizationEndpoint.status === 'failed' && '❌ Failed'}
          {testResults.authorizationEndpoint.status === 'error' && '❌ Error'}
        </div>

        {testResults.authorizationEndpoint.response && (
          <div className="mt-2 text-xs text-gray-400 bg-black p-2 rounded max-h-24 overflow-y-auto">
            {JSON.stringify(testResults.authorizationEndpoint.response, null, 2)}
          </div>
        )}

        {testResults.authorizationEndpoint.error && (
          <div className="mt-2 text-xs text-red-400 bg-black p-2 rounded">
            {testResults.authorizationEndpoint.error}
          </div>
        )}

        {testResults.authorizationEndpoint.wsUrl && (
          <div className="mt-2 text-xs text-gray-400">
            WebSocket URL: {testResults.authorizationEndpoint.wsUrl}
          </div>
        )}
      </div>

      {/* WebSocket Connection */}
      <div className="mb-4 p-3 bg-gray-800 rounded border border-gray-600">
        <h3 className="font-semibold text-white mb-2">3. WebSocket Connection</h3>
        <div className={`text-sm font-semibold ${
          testResults.websocketConnection.status === 'connected' ? 'text-green-400' :
          testResults.websocketConnection.status === 'error' ? 'text-red-400' :
          testResults.websocketConnection.status === 'timeout' ? 'text-orange-400' :
          'text-gray-400'
        }`}>
          {testResults.websocketConnection.status === 'pending' && '⏳ Testing...'}
          {testResults.websocketConnection.status === 'connected' && '✅ Connected'}
          {testResults.websocketConnection.status === 'error' && '❌ Error'}
          {testResults.websocketConnection.status === 'timeout' && '⏱️ Timeout'}
        </div>

        {testResults.websocketConnection.error && (
          <div className="mt-2 text-xs text-red-400 bg-black p-2 rounded">
            {testResults.websocketConnection.error}
          </div>
        )}
      </div>

      <button
        onClick={runDiagnostics}
        className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-semibold"
      >
        🔄 Re-run Diagnostics
      </button>
    </div>
  )
}
