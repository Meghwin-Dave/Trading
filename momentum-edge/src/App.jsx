import { useState } from 'react'
import { motion } from 'framer-motion'
import Navbar from './components/Navbar'
import MarketOverview from './components/MarketOverview'
import BestTradeCard from './components/BestTradeCard'
import AnalysisPanel from './components/AnalysisPanel'
import ChartSection from './components/ChartSection'
import ControlsPanel from './components/ControlsPanel'
import AlertsHistory from './components/AlertsHistory'
import { useMarketData } from './hooks/useMarketData'
import PerformanceDashboard from './components/PerformanceDashboard'

export default function App() {
  const [darkMode, setDarkMode] = useState(true)
  const [selectedSymbol, setSelectedSymbol] = useState('BANKNIFTY')
  const [alertsEnabled, setAlertsEnabled] = useState(true)
  const [intradayMode, setIntradayMode] = useState(true)

  const {
    marketOpen, marketData, multiTFData,
    bestSetup, aligned,
    history, scanRunning, runScan, lastScanTime,
    tradeLog, performanceStats, markOutcome,
  } = useMarketData()

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div
        className="min-h-screen"
        style={{
          background: darkMode
            ? 'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(59,130,246,0.08) 0%, transparent 60%), #080d14'
            : 'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(59,130,246,0.06) 0%, transparent 60%), #f0f4f8',
        }}
      >
        <Navbar
          darkMode={darkMode}
          onToggleDark={() => setDarkMode(d => !d)}
          marketOpen={marketOpen}
        />

        <div className="max-w-screen-xl mx-auto px-4 py-6 space-y-6">
          <ControlsPanel
            darkMode={darkMode}
            marketOpen={marketOpen}
            selectedSymbol={selectedSymbol}
            onSelectSymbol={setSelectedSymbol}
            intradayMode={intradayMode}
            onToggleIntraday={() => setIntradayMode(m => !m)}
            alertsEnabled={alertsEnabled}
            onToggleAlerts={() => setAlertsEnabled(a => !a)}
            onRunScan={runScan}
            scanRunning={scanRunning}
          />

          <MarketOverview
            marketData={marketData}
            darkMode={darkMode}
            selectedSymbol={selectedSymbol}
            onSelectSymbol={setSelectedSymbol}
          />

          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2">
              <BestTradeCard
                bestSetup={bestSetup}
                aligned={aligned}
                darkMode={darkMode}
                alertsEnabled={alertsEnabled}
              />
            </div>
            <div className="col-span-1">
              <AnalysisPanel symbol={selectedSymbol} darkMode={darkMode} multiTFData={multiTFData} />
            </div>
          </div>

          <ChartSection
            symbol={selectedSymbol}
            darkMode={darkMode}
            intradayMode={intradayMode}
            symbolData={marketData[selectedSymbol]}
          />

          <PerformanceDashboard
            tradeLog={tradeLog}
            stats={performanceStats}
            darkMode={darkMode}
            onMarkOutcome={markOutcome}
          />

          <AlertsHistory history={history} darkMode={darkMode} />

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={`text-center text-[10px] pb-4 ${darkMode ? 'text-slate-700' : 'text-slate-400'}`}
          >
            Momentum Edge · Data is simulated for demo purposes only · Not financial advice
          </motion.p>
        </div>
      </div>
    </div>
  )
}
