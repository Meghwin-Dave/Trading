import { motion } from 'framer-motion'
import MarketCard from './MarketCard'
import { SYMBOLS } from '../data/mockData'

export default function MarketOverview({ marketData, darkMode, selectedSymbol, onSelectSymbol }) {
  return (
    <section>
      <motion.h2
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        className={`text-xs font-semibold uppercase tracking-widest mb-3 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}
      >
        Market Overview
      </motion.h2>
      <div className="grid grid-cols-3 gap-3">
        {SYMBOLS.map((sym, i) => (
          <motion.div
            key={sym}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <MarketCard
              symbol={sym}
              data={marketData[sym]}
              darkMode={darkMode}
              selected={selectedSymbol === sym}
              onClick={onSelectSymbol}
            />
          </motion.div>
        ))}
      </div>
    </section>
  )
}
