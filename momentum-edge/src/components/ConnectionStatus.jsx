import { useState, useEffect } from 'react'
import { Wifi, WifiOff, Cloud, Database } from 'lucide-react'
import { kiteManager } from '../utils/kiteConnect'

const USE_REAL_DATA = import.meta.env.VITE_USE_REAL_DATA === 'true'

export default function ConnectionStatus({ darkMode }) {
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    if (!USE_REAL_DATA) return

    // Check Kite connection status every 2 seconds
    const interval = setInterval(() => {
      setIsConnected(kiteManager.isConnected())
    }, 2000)

    return () => clearInterval(interval)
  }, [])

  // If simulator mode, show that instead
  if (!USE_REAL_DATA) {
    return (
      <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border ${
        darkMode
          ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
          : 'bg-blue-50 text-blue-600 border-blue-200'
      }`}>
        <Database size={12} />
        Simulated Data
      </div>
    )
  }

  // Real data mode
  return (
    <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
      isConnected
        ? darkMode
          ? 'bg-green-500/10 text-green-400 border-green-500/20'
          : 'bg-green-50 text-green-600 border-green-200'
        : darkMode
          ? 'bg-red-500/10 text-red-400 border-red-500/20'
          : 'bg-red-50 text-red-600 border-red-200'
    }`}>
      {isConnected ? (
        <>
          <Wifi size={12} className="animate-pulse" />
          Live Data
        </>
      ) : (
        <>
          <WifiOff size={12} />
          Disconnected
        </>
      )}
    </div>
  )
}
