import { motion } from 'framer-motion'
import { Activity, Sun, Moon, Zap } from 'lucide-react'
import { useClock } from '../hooks/useClock'
import ConnectionStatus from './ConnectionStatus'

export default function Navbar({ darkMode, onToggleDark, marketOpen }) {
  const time = useClock()

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className={`sticky top-0 z-50 flex items-center justify-between px-6 py-3 border-b ${
        darkMode
          ? 'bg-[#080d14]/90 border-white/8 backdrop-blur-xl'
          : 'bg-white/90 border-black/8 backdrop-blur-xl'
      }`}
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
          <Zap size={16} className="text-white" fill="white" />
        </div>
        <div>
          <span className={`font-bold text-lg tracking-tight ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Momentum
          </span>
          <span className="font-bold text-lg tracking-tight text-blue-500"> Edge</span>
        </div>
      </div>

      {/* Center status */}
      <div className="flex items-center gap-3">
        <motion.div
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${
            marketOpen
              ? 'bg-green-500/15 text-green-400 border border-green-500/25'
              : 'bg-red-500/15 text-red-400 border border-red-500/25'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${marketOpen ? 'bg-green-400' : 'bg-red-400'}`} />
          {marketOpen ? 'MARKET OPEN' : 'MARKET CLOSED'}
        </motion.div>
        <ConnectionStatus darkMode={darkMode} />
        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono ${
          darkMode ? 'bg-white/5 text-slate-300' : 'bg-black/5 text-slate-600'
        }`}>
          <Activity size={11} />
          {time}
        </div>
      </div>

      {/* Right: dark toggle */}
      <button
        onClick={onToggleDark}
        className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
          darkMode ? 'bg-white/8 hover:bg-white/12 text-slate-300' : 'bg-black/5 hover:bg-black/10 text-slate-600'
        }`}
      >
        {darkMode ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    </motion.nav>
  )
}
