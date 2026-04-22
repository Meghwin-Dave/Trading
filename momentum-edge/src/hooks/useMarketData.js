/**
 * Real-time market data hook.
 *
 * Supports three data sources:
 *   1. Simulator (VITE_USE_REAL_DATA=false)
 *   2. Kite Connect (VITE_DATA_SOURCE=kite)
 *   3. Upstox (VITE_DATA_SOURCE=upstox)
 *
 * Data flow:
 *   [Data Source] → CandleSimulator / kiteConnect / upstoxConnect
 *       ↓
 *   scanSymbol(symbol, candles)     ← pure strategy engine
 *       ↓
 *   getBestSetup(allSetups)         ← ranked, single best trade
 *       ↓
 *   setState({ marketData, bestSetup, aligned, multiTFData })
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { CandleSimulator } from '../utils/candleSimulator'
import { scanSymbol, getBestSetup, isAligned } from '../utils/strategyEngine'
import { playAlertBeep } from '../utils/audioAlert'
import { SYMBOLS } from '../data/mockData'
import { kiteManager } from '../utils/kiteConnect'
import { upstoxAutoManager } from '../utils/upstoxAuto'
import { yfinanceManager } from '../utils/yahooFinanceConnect'
import {
  loadTradeLog, updateTradeOutcome, updatePerformance,
  buildTradeEntry, adjustConfidence, shouldRejectTrade,
  getStats, seedDemoTrades, bustStatsCache,
} from '../utils/adaptiveEngine'

const USE_REAL_DATA = import.meta.env.VITE_USE_REAL_DATA === 'true'
const DATA_SOURCE = import.meta.env.VITE_DATA_SOURCE || 'yahoo' // 'kite', 'upstox', or 'yahoo'
const dataManager = DATA_SOURCE === 'upstox' ? upstoxAutoManager :
                    DATA_SOURCE === 'kite' ? kiteManager :
                    yfinanceManager

// ─── Helpers ─────────────────────────────────────────────────────────────────

function isMarketOpen() {
  const ist   = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
  const total = ist.getHours() * 60 + ist.getMinutes()
  const day   = ist.getDay()
  return day > 0 && day < 6 && total >= 555 && total < 930  // 09:15–15:30 weekdays
}

function currentTimeIST() {
  return new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false,
  })
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useMarketData() {
  const simsRef      = useRef(null)   // { [symbol]: CandleSimulator }
  const prevCloseRef = useRef({})     // { [symbol]: number }  ← first observed price
  const prevBestRef  = useRef(null)   // { symbol, direction, score } — for alert dedup
  const engineRef    = useRef(null)   // latest engine fn (avoids stale closures)

  const [marketOpen,       setMarketOpen]       = useState(isMarketOpen())
  const [marketData,       setMarketData]       = useState({})
  const [multiTFData,      setMultiTFData]      = useState({})
  const [bestSetup,        setBestSetup]        = useState(null)
  const [aligned,          setAligned]          = useState(false)
  const [history,          setHistory]          = useState([])
  const [scanRunning,      setScanRunning]      = useState(false)
  const [lastScanTime,     setLastScanTime]     = useState(null)
  const [tradeLog,         setTradeLog]         = useState(() => loadTradeLog())
  const [performanceStats, setPerformanceStats] = useState(() => getStats(loadTradeLog()))

  // ── Engine function (re-assigned each render so it sees fresh state) ────────
  engineRef.current = () => {
    const newMarketData  = {}
    const newMultiTFData = {}
    const freshSetups    = []

    for (const sym of SYMBOLS) {
      let candles = []

      if (USE_REAL_DATA) {
        // Get candles from Kite or Upstox
        candles = dataManager.getCandles(sym) || []
      } else {
        // Get candles from simulator
        if (!simsRef.current) return
        const sim = simsRef.current[sym]
        candles = sim.getCandles()
      }

      if (candles.length < 20) continue

      if (!prevCloseRef.current[sym] && candles.length > 0) {
        prevCloseRef.current[sym] = candles[0].close
      }

      const result = scanSymbol(sym, candles, prevCloseRef.current[sym] ?? 0)
      if (!result) continue

      newMarketData[sym]  = result
      newMultiTFData[sym] = result.multiTF

      if (result.setup) freshSetups.push(result.setup)
    }

    setMarketData(newMarketData)
    setMultiTFData(newMultiTFData)
    setMarketOpen(isMarketOpen())
    setLastScanTime(new Date())

    // ── Best trade selection ─────────────────────────────────────────────────
    const alignedNow = isAligned(newMarketData)
    const bestRaw    = getBestSetup(freshSetups)
    let   best       = alignedNow ? bestRaw : null

    // ── Adaptive layer: enrich with confidence adjustment + filter ───────────
    if (best) {
      const currentLog = loadTradeLog()
      const stats      = getStats(currentLog)
      const scanResult = newMarketData[best.symbol] ?? {}

      const { adjustedConfidence, delta, reasons } = adjustConfidence(best, stats)
      const { reject, reasons: rejectReasons }     = shouldRejectTrade(best, stats, currentLog)

      best = {
        ...best,
        adjustedConfidence,
        confidenceDelta:   delta,
        confidenceReasons: reasons,
        rejected:          reject,
        rejectReasons,
        _nearResistance:   scanResult.pdh && best.tradePlan?.entry
          ? Math.abs(best.tradePlan.entry - scanResult.pdh) / best.tradePlan.entry < 0.003
          : false,
      }

      // Log as pending trade when a genuinely new setup appears
      const prevId = prevBestRef.current?.id
      if (best.id !== prevId) {
        const entry    = buildTradeEntry(best, scanResult)
        const newTrades = updatePerformance(entry)
        setTradeLog([...newTrades])
        setPerformanceStats(getStats(newTrades))
      }
    }

    setBestSetup(best)
    setAligned(alignedNow)

    // ── Alert: fire only on new best setup or significant score improvement ──
    if (best && best.adjustedConfidence >= 0.60 && !best.rejected) {
      const prev        = prevBestRef.current
      const bestKey     = `${best.symbol}:${best.direction}`
      const prevKey     = prev ? `${prev.symbol}:${prev.direction}` : null
      const isNew       = bestKey !== prevKey
      const scoreJumped = !isNew && prev && best.score >= (prev.score ?? 0) + 2

      if (isNew || scoreJumped) {
        playAlertBeep()
        setHistory(h => [
          { id: best.id, symbol: best.symbol, direction: best.direction,
            time: currentTimeIST(), outcome: 'Pending' },
          ...h,
        ].slice(0, 20))
      }
    }

    prevBestRef.current = best
      ? { id: best.id, symbol: best.symbol, direction: best.direction, score: best.score }
      : null
  }

  // ── Load existing trade log from localStorage (if any) ────────────────────
  // Demo seeding removed — only real trades are logged
  useEffect(() => {
    const existing = loadTradeLog()
    bustStatsCache()
    setTradeLog([...existing])
    setPerformanceStats(getStats(existing))
  }, [])

  // ── Initialise data source & seed initial market data ─────────────────────
  useEffect(() => {
    if (USE_REAL_DATA) {
      // Connect to live data (Kite or Upstox)
      const sourceName = DATA_SOURCE === 'upstox' ? 'Upstox' : 'Kite'
      console.log(`📡 Connecting to ${sourceName}...`)

      dataManager.connect(
        () => {
          console.log(`✅ ${sourceName} connected, populating initial data...`)
          if (isMarketOpen()) {
            engineRef.current()
          }
        },
        (err) => {
          console.error(`❌ ${sourceName} connection failed:`, err)
        }
      )

      return () => {
        dataManager.disconnect()
      }
    } else {
      // Use simulator
      simsRef.current = {}
      for (const sym of SYMBOLS) {
        simsRef.current[sym] = new CandleSimulator(sym)
      }
      if (isMarketOpen()) {
        engineRef.current()
      } else {
        const newMarketData  = {}
        const newMultiTFData = {}
        for (const sym of SYMBOLS) {
          const candles = simsRef.current[sym].getCandles()
          if (!prevCloseRef.current[sym] && candles.length > 0) {
            prevCloseRef.current[sym] = candles[0].close
          }
          const result = scanSymbol(sym, candles, prevCloseRef.current[sym] ?? 0)
          if (result) {
            newMarketData[sym]  = result
            newMultiTFData[sym] = result.multiTF
          }
        }
        setMarketData(newMarketData)
        setMultiTFData(newMultiTFData)
      }
    }
  }, [])

  // ── Main engine loop ──────────────────────────────────────────────────────
  useEffect(() => {
    if (USE_REAL_DATA) {
      // Real data: engine runs periodically to check for new setups
      // (ticks trigger updates via dataManager callbacks)
      const checkInterval = setInterval(() => {
        setMarketOpen(isMarketOpen())
        if (!isMarketOpen()) return
        // Candles are updated by WebSocket in real-time
        // Just run the engine periodically to check for new setups
        engineRef.current()
      }, 5_000)
      return () => clearInterval(checkInterval)
    } else {
      // Simulator: runs every 5 seconds
      const id = setInterval(() => {
        if (!simsRef.current) return
        setMarketOpen(isMarketOpen())
        if (!isMarketOpen()) return
        for (const sym of SYMBOLS) simsRef.current[sym].next()
        engineRef.current()
      }, 5_000)
      return () => clearInterval(id)
    }
  }, [])

  // ── Manual scan — only runs during market hours ───────────────────────────
  const runScan = useCallback(() => {
    if (!simsRef.current || !isMarketOpen()) return
    setScanRunning(true)
    setTimeout(() => {
      for (const sym of SYMBOLS) {
        simsRef.current[sym].next()
        simsRef.current[sym].next()
        simsRef.current[sym].next()
      }
      engineRef.current()
      setScanRunning(false)
    }, 1_500)
  }, [])

  // ── Mark a logged trade's outcome (WIN / LOSS / BREAKEVEN) ────────────────
  const markOutcome = useCallback((id, outcome, pnl = 0) => {
    const updated = updateTradeOutcome(id, outcome, pnl)
    bustStatsCache()
    const newStats = getStats(updated)
    setTradeLog([...updated])
    setPerformanceStats(newStats)
  }, [])

  return {
    marketOpen, marketData, multiTFData,
    bestSetup, aligned,
    history, scanRunning, runScan, lastScanTime,
    tradeLog, performanceStats, markOutcome,
  }
}
