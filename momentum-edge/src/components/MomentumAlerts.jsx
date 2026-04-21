import { motion, AnimatePresence } from 'framer-motion'
import { Bell, BellOff, Zap } from 'lucide-react'
import AlertCard from './AlertCard'

export default function MomentumAlerts({ alerts, darkMode, alertsEnabled, onToggleAlerts }) {
  const active = alerts.filter(a => a.active)
  const shown = alertsEnabled ? active : []

  return (
    <section>
      {/* Section header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-orange-500 to-pink-600 flex items-center justify-center">
            <Zap size={12} className="text-white" fill="white" />
          </div>
          <h2 className={`text-xs font-semibold uppercase tracking-widest ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
            Momentum Alerts
          </h2>
          {active.length > 0 && alertsEnabled && (
            <motion.span
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="px-1.5 py-0.5 text-[10px] font-bold bg-orange-500/20 text-orange-400 rounded-full border border-orange-500/30"
            >
              {active.length} LIVE
            </motion.span>
          )}
        </div>
        <button
          onClick={onToggleAlerts}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
            alertsEnabled
              ? 'bg-green-500/15 text-green-400 border border-green-500/25 hover:bg-green-500/25'
              : 'bg-red-500/15 text-red-400 border border-red-500/25 hover:bg-red-500/25'
          }`}
        >
          {alertsEnabled ? <Bell size={12} /> : <BellOff size={12} />}
          {alertsEnabled ? 'Alerts ON' : 'Alerts OFF'}
        </button>
      </div>

      {/* Alert cards */}
      <AnimatePresence mode="popLayout">
        {shown.length > 0 ? (
          <div className="grid grid-cols-1 gap-3">
            {shown.map(alert => (
              <AlertCard key={alert.id} alert={alert} darkMode={darkMode} />
            ))}
          </div>
        ) : (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`rounded-2xl border border-dashed p-8 text-center ${
              darkMode ? 'border-white/10 bg-white/2' : 'border-gray-200 bg-gray-50'
            }`}
          >
            <Bell size={28} className={`mx-auto mb-2 ${darkMode ? 'text-slate-600' : 'text-gray-300'}`} />
            <p className={`text-sm font-medium ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
              {alertsEnabled
                ? 'No high-probability momentum setup right now.'
                : 'Alerts are disabled. Turn them on to see signals.'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
