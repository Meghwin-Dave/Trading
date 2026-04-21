import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BarChart2, ArrowUp, ArrowDown, Minus } from 'lucide-react'

const TFS = ['5m', '15m', '1D']

function StatusBadge({ value }) {
  const bull = ['Above', 'Bullish', 'HH/HL', 'Spike'].includes(value)
  const bear = ['Below', 'Bearish', 'LH/LL'].includes(value)
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
      bull
        ? 'bg-green-500/15 text-green-400 border border-green-500/25'
        : bear
          ? 'bg-red-500/15 text-red-400 border border-red-500/25'
          : 'bg-slate-500/15 text-slate-400 border border-slate-500/25'
    }`}>
      {bull ? <ArrowUp size={9} /> : bear ? <ArrowDown size={9} /> : <Minus size={9} />}
      {value}
    </span>
  )
}

const INDICATOR_LABELS = [
  { key: 'vwap',      label: 'VWAP Status'      },
  { key: 'ema',       label: 'EMA Alignment'     },
  { key: 'structure', label: 'Market Structure'  },
  { key: 'volume',    label: 'Volume'            },
  { key: 'oi',        label: 'OI Trend'          },
]

export default function AnalysisPanel({ symbol, darkMode, multiTFData }) {
  const [activeTF, setActiveTF] = useState('5m')
  // Use live engine data; fall back to loading placeholder
  const data = multiTFData?.[symbol]?.[activeTF]

  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <BarChart2 size={14} className="text-blue-400" />
          <h2 className={`text-xs font-semibold uppercase tracking-widest ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
            Analysis — {symbol}
          </h2>
        </div>
        {/* TF tabs */}
        <div className={`flex items-center gap-1 p-1 rounded-xl ${darkMode ? 'bg-white/5' : 'bg-gray-100'}`}>
          {TFS.map(tf => (
            <button
              key={tf}
              onClick={() => setActiveTF(tf)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all duration-150 ${
                activeTF === tf
                  ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
                  : darkMode ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTF + symbol}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className={`rounded-2xl border p-4 ${
            darkMode ? 'glass border-white/8' : 'bg-white border-gray-200 shadow-sm'
          }`}
        >
          <div className="space-y-3">
            {INDICATOR_LABELS.map(({ key, label }) => (
              <div key={key} className="flex items-center justify-between">
                <span className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>{label}</span>
                <StatusBadge value={data?.[key] ?? '…'} />
              </div>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  )
}
