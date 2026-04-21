import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown, Minus, ArrowUpDown, RotateCcw, Layers } from 'lucide-react'
import Sparkline from './Sparkline'
import { SYMBOL_META } from '../data/mockData'

const TREND_CFG = {
  Bullish: { color: '#00d084', Icon: TrendingUp,  label: 'Bullish', bg: 'bg-green-500/10', border: 'border-green-500/20', text: 'text-green-400' },
  Bearish: { color: '#ff4d6d', Icon: TrendingDown, label: 'Bearish', bg: 'bg-red-500/10',   border: 'border-red-500/20',   text: 'text-red-400'   },
  Neutral: { color: '#64748b', Icon: Minus,        label: 'Neutral', bg: 'bg-slate-500/10', border: 'border-slate-500/20', text: 'text-slate-400' },
}

const STATE_CFG = {
  Trending: { label: 'Trending',  Icon: ArrowUpDown,  cls: 'bg-blue-500/12 text-blue-400 border-blue-500/25'    },
  Reversal: { label: 'Reversal',  Icon: RotateCcw,    cls: 'bg-orange-500/12 text-orange-400 border-orange-500/25' },
  Range:    { label: 'Range',     Icon: Layers,       cls: 'bg-slate-500/12 text-slate-400 border-slate-500/25'  },
}

export default function MarketCard({ symbol, data, darkMode, selected, onClick }) {
  if (!data) return null
  const meta     = SYMBOL_META[symbol]
  const trendCfg = TREND_CFG[data.trend]   ?? TREND_CFG.Neutral
  const stateCfg = STATE_CFG[data.marketState] ?? STATE_CFG.Range

  return (
    <motion.div
      layout
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onClick(symbol)}
      className={`cursor-pointer rounded-2xl p-4 border transition-all duration-200 ${
        selected
          ? `border-blue-500/50 ${darkMode ? 'bg-blue-500/10' : 'bg-blue-50'}`
          : darkMode
            ? 'glass border-white/8 hover:border-white/16'
            : 'bg-white border-gray-200 hover:border-blue-300 shadow-sm'
      }`}
    >
      {/* Header row */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className={`text-xs font-medium mb-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{meta.exchange}</p>
          <h3 className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{symbol}</h3>
          <p className={`text-[10px] ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>{meta.fullName}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold ${trendCfg.bg} ${trendCfg.border} border ${trendCfg.text}`}>
            <trendCfg.Icon size={10} />
            {trendCfg.label}
          </div>
          <div className={`flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold border ${stateCfg.cls}`}>
            <stateCfg.Icon size={9} />
            {stateCfg.label}
          </div>
        </div>
      </div>

      {/* Price */}
      <div className="mb-2">
        <span className={`text-2xl font-bold tabular-nums ${darkMode ? 'text-white' : 'text-gray-900'}`}>
          {data.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
        <span className={`ml-2 text-sm font-semibold tabular-nums ${data.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
          {data.change >= 0 ? '+' : ''}{data.change}%
        </span>
      </div>

      {/* VWAP + EMA badges */}
      <div className="flex items-center gap-1.5 mb-3 flex-wrap">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
          data.vwapStatus === 'Above'
            ? 'bg-green-500/10 text-green-400 border-green-500/20'
            : 'bg-red-500/10 text-red-400 border-red-500/20'
        }`}>
          <span className={`w-1 h-1 rounded-full ${data.vwapStatus === 'Above' ? 'bg-green-400' : 'bg-red-400'}`} />
          VWAP {data.vwapStatus}
        </span>
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
          data.emaAlign === 'bullish'
            ? 'bg-green-500/10 text-green-400 border-green-500/20'
            : data.emaAlign === 'bearish'
              ? 'bg-red-500/10 text-red-400 border-red-500/20'
              : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
        }`}>
          EMA {data.emaAlign === 'bullish' ? '↑' : data.emaAlign === 'bearish' ? '↓' : '→'}
        </span>
      </div>

      {/* Sparkline */}
      <Sparkline data={data.sparkline} color={trendCfg.color} />
    </motion.div>
  )
}
