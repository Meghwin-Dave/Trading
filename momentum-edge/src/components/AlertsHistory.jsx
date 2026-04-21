import { motion } from 'framer-motion'
import { History, TrendingUp, TrendingDown } from 'lucide-react'

export default function AlertsHistory({ history, darkMode }) {
  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <History size={14} className="text-slate-400" />
        <h2 className={`text-xs font-semibold uppercase tracking-widest ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
          Recent Alert History
        </h2>
      </div>

      <div className={`rounded-2xl border overflow-hidden ${
        darkMode ? 'glass border-white/8' : 'bg-white border-gray-200 shadow-sm'
      }`}>
        {/* Table header */}
        <div className={`grid grid-cols-4 gap-4 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-widest border-b ${
          darkMode ? 'text-slate-600 border-white/6 bg-white/2' : 'text-slate-400 border-gray-100 bg-gray-50'
        }`}>
          <span>Symbol</span>
          <span>Direction</span>
          <span>Time</span>
          <span>Outcome</span>
        </div>

        {/* Rows */}
        {history.map((row, i) => {
          const isBull = row.direction === 'bullish'
          const isWin = row.outcome.startsWith('Win')
          const isSL = row.outcome.startsWith('SL')
          const isPending = row.outcome === 'Pending'

          return (
            <motion.div
              key={row.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className={`grid grid-cols-4 gap-4 px-4 py-3 text-xs items-center border-b last:border-b-0 ${
                darkMode
                  ? 'border-white/4 hover:bg-white/3 transition-colors'
                  : 'border-gray-50 hover:bg-gray-50 transition-colors'
              }`}
            >
              {/* Symbol */}
              <span className={`font-semibold ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>
                {row.symbol}
              </span>

              {/* Direction */}
              <span className={`flex items-center gap-1 font-medium ${
                isBull ? 'text-green-400' : 'text-red-400'
              }`}>
                {isBull
                  ? <TrendingUp size={11} />
                  : <TrendingDown size={11} />}
                {isBull ? 'Bullish' : 'Bearish'}
              </span>

              {/* Time */}
              <span className={darkMode ? 'text-slate-500' : 'text-slate-400'}>
                {row.time}
              </span>

              {/* Outcome */}
              <span className={`font-semibold ${
                isPending
                  ? darkMode ? 'text-slate-400' : 'text-slate-400'
                  : isWin
                    ? 'text-green-400'
                    : isSL
                      ? 'text-red-400'
                      : darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}>
                {row.outcome}
              </span>
            </motion.div>
          )
        })}
      </div>
    </section>
  )
}
