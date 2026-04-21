import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { LineChart, Minus } from 'lucide-react'

const TV_SYMBOL_MAP = {
  NIFTY:     'NSE:NIFTY',
  BANKNIFTY: 'NSE:BANKNIFTY',
  FINNIFTY:  'NSE:FINNIFTY',
}

export default function ChartSection({ symbol, darkMode, intradayMode, symbolData }) {
  const containerRef = useRef(null)

  // Live key levels from engine; fall back to em-dashes while data loads
  const pdh  = symbolData?.pdh  ?? '—'
  const pdl  = symbolData?.pdl  ?? '—'
  const vwap = symbolData?.vwap ?? '—'

  useEffect(() => {
    if (!containerRef.current) return
    containerRef.current.innerHTML = ''

    const script = document.createElement('script')
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js'
    script.type = 'text/javascript'
    script.async = true
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: TV_SYMBOL_MAP[symbol] ?? 'NSE:NIFTY',
      interval: intradayMode ? '5' : 'D',
      timezone: 'Asia/Kolkata',
      theme: darkMode ? 'dark' : 'light',
      style: '1',
      locale: 'en',
      backgroundColor: darkMode ? 'rgba(8,13,20,0)' : 'rgba(255,255,255,0)',
      gridColor: darkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
      hide_top_toolbar: false,
      hide_legend: false,
      allow_symbol_change: false,
      save_image: false,
      studies: ['VWAP@tv-basicstudies', 'MASimple@tv-basicstudies'],
      support_host: 'https://www.tradingview.com',
    })

    const wrapper = document.createElement('div')
    wrapper.className = 'tradingview-widget-container__widget'
    wrapper.style.height = '100%'
    wrapper.style.width = '100%'
    containerRef.current.appendChild(wrapper)
    containerRef.current.appendChild(script)

    return () => {
      if (containerRef.current) containerRef.current.innerHTML = ''
    }
  }, [symbol, darkMode, intradayMode])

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
        <div
          ref={containerRef}
          className="tradingview-widget-container"
          style={{ height: '100%', width: '100%' }}
        />
      </motion.div>
    </section>
  )
}
