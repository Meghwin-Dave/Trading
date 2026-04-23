import { motion } from 'framer-motion'
import { LineChart, Minus } from 'lucide-react'

const TV_SYMBOL_MAP = {
  NIFTY:     'NSE:NIFTY50',
  BANKNIFTY: 'NSE:BANKNIFTY',
  FINNIFTY:  'NSE:CNXFINANCE',
}

export default function ChartSection({ symbol, darkMode, intradayMode, symbolData }) {
  // Live key levels from engine; fall back to em-dashes while data loads
  const pdh  = symbolData?.pdh  ?? '—'
  const pdl  = symbolData?.pdl  ?? '—'
  const vwap = symbolData?.vwap ?? '—'

  // Build iframe URL for TradingView embed — stable, no DOM race conditions
  const tvSymbol = TV_SYMBOL_MAP[symbol] ?? 'NSE:NIFTY50'
  const iframeUrl = `https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(tvSymbol)}`
    + `&interval=${intradayMode ? '5' : 'D'}`
    + `&theme=${darkMode ? 'dark' : 'light'}`
    + `&timezone=Asia/Kolkata`
    + `&style=1`
    + `&locale=en`
    + `&hide_top_toolbar=0`
    + `&hide_legend=0`
    + `&allow_symbol_change=0`
    + `&save_image=0`
    + `&studies=${encodeURIComponent('["VWAP@tv-basicstudies","MASimple@tv-basicstudies"]')}`
    + `&withdateranges=1`

  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <LineChart size={14} className="text-purple-400" />
          <h2 className={`text-xs font-semibold uppercase tracking-widest ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
            Chart — {symbol} {intradayMode ? '(5m)' : '(Daily)'}
          </h2>
        </div>
        {/* Live key levels from strategy engine */}
        <div className="flex items-center gap-2">
          {[
            { label: 'PDH',  value: pdh,  color: 'text-green-400' },
            { label: 'PDL',  value: pdl,  color: 'text-red-400'   },
            { label: 'VWAP', value: vwap, color: 'text-blue-400'  },
          ].map(l => (
            <div key={l.label} className={`text-[10px] flex items-center gap-1 px-2 py-1 rounded-lg ${
              darkMode ? 'bg-white/5' : 'bg-gray-100'
            }`}>
              <Minus size={9} className={l.color} />
              <span className={darkMode ? 'text-slate-400' : 'text-slate-500'}>{l.label}</span>
              <span className={`font-bold tabular-nums ${l.color}`}>
                {typeof l.value === 'number' ? l.value.toLocaleString('en-IN') : l.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      <motion.div
        layout
        className={`rounded-2xl border overflow-hidden ${
          darkMode ? 'border-white/8 bg-[#080d14]' : 'border-gray-200 bg-white shadow-sm'
        }`}
        style={{ height: 380 }}
      >
        <iframe
          key={`${symbol}-${darkMode}-${intradayMode}`}
          src={iframeUrl}
          title={`${symbol} chart`}
          style={{ height: '100%', width: '100%', border: 0 }}
          allow="clipboard-copy"
        />
      </motion.div>
    </section>
  )
}
