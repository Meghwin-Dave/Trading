import { motion } from 'framer-motion'
import { RefreshCw, SlidersHorizontal, Clock, Sun } from 'lucide-react'
import { SYMBOLS, SYMBOL_META } from '../data/mockData'

export default function ControlsPanel({
  darkMode,
  marketOpen,
  selectedSymbol,
  onSelectSymbol,
  intradayMode,
  onToggleIntraday,
  alertsEnabled,
  onToggleAlerts,
  onRunScan,
  scanRunning,
}) {
  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <SlidersHorizontal size={14} className="text-slate-400" />
        <h2 className={`text-xs font-semibold uppercase tracking-widest ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
          Controls
        </h2>
      </div>
      <div className={`rounded-2xl border p-4 flex flex-wrap items-center gap-3 ${
        darkMode ? 'glass border-white/8' : 'bg-white border-gray-200 shadow-sm'
      }`}>
        {/* Symbol selector */}
        <div className="flex items-center gap-1">
          <span className={`text-[10px] uppercase tracking-wider mr-1 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>Symbol</span>
          <div className={`flex items-center gap-1 p-1 rounded-xl ${darkMode ? 'bg-white/5' : 'bg-gray-100'}`}>
            {SYMBOLS.map(sym => (
              <button
                key={sym}
                onClick={() => onSelectSymbol(sym)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  selectedSymbol === sym
                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
                    : darkMode ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {sym}
              </button>
            ))}
          </div>
        </div>

        <div className={`w-px h-6 ${darkMode ? 'bg-white/10' : 'bg-gray-200'}`} />

        {/* Intraday toggle */}
        <button
          onClick={onToggleIntraday}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            intradayMode
              ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
              : darkMode
                ? 'bg-white/5 text-slate-400 border border-white/8 hover:bg-white/10'
                : 'bg-gray-100 text-slate-500 border border-gray-200 hover:bg-gray-200'
          }`}
        >
          <Clock size={12} />
          Intraday
        </button>

        {/* Alerts toggle */}
        <button
          onClick={onToggleAlerts}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            alertsEnabled
              ? 'bg-green-500/20 text-green-400 border border-green-500/30'
              : darkMode
                ? 'bg-white/5 text-slate-400 border border-white/8 hover:bg-white/10'
                : 'bg-gray-100 text-slate-500 border border-gray-200 hover:bg-gray-200'
          }`}
        >
          <Sun size={12} />
          {alertsEnabled ? 'Alerts ON' : 'Alerts OFF'}
        </button>

        <div className="flex-1" />

        {/* Run scan */}
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={onRunScan}
          disabled={scanRunning || !marketOpen}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
          title={!marketOpen ? 'Scanning only available during market hours (09:15–15:30 IST)' : ''}
        >
          <RefreshCw size={12} className={scanRunning ? 'animate-spin' : ''} />
          {!marketOpen ? 'Market Closed' : scanRunning ? 'Scanning…' : 'Run Live Scan'}
        </motion.button>
      </div>
    </section>
  )
}
