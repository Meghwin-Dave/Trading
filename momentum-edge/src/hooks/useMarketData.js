/**
 * Real-time market data hook.
 *
 * Data flow:
 *   CandleSimulator.next()          ← swap with WebSocket/Kite/Upstox here
 *       ↓
 *   scanSymbol(symbol, candles)     ← pure strategy engine
 *       ↓
 *   getBestSetup(allSetups)         ← ranked, single best trade
 *       ↓
 *   setState({ marketData, bestSetup, aligned, multiTFData })
 *
 * Engine ticks every 5 seconds.  "Run Live Scan" forces 3 extra candles + re-scan.
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { CandleSimulator } from '../utils/candleSimulator'
import { scanSymbol, getBestSetup, isAligned } from '../utils/strategyEngine'
import { playAlertBeep } from '../utils/audioAlert'
import { SYMBOLS } from '../data/mockData'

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

  const [marketOpen,  setMarketOpen]  = useState(isMarketOpen())
  const [marketData,  setMarketData]  = useState({})
  const [multiTFData, setMultiTFData] = useState({})
  const [bestSetup,   setBestSetup]   = useState(null)
  const [aligned,     setAligned]     = useState(false)
  const [history,     setHistory]     = useState([])
  const [scanRunning, setScanRunning] = useState(false)
  const [lastScanTime, setLastScanTime] = useState(null)

  // ── Engine function (re-assigned each render so it sees fresh state) ────────
  engineRef.current = () => {
    if (!simsRef.current) return

    const newMarketData  = {}
    const newMultiTFData = {}
    const freshSetups    = []

    for (const sym of SYMBOLS) {
      const sim     = simsRef.current[sym]
      const candles = sim.getCandles()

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
    const alignedNow  = isAligned(newMarketData)
    const bestRaw     = getBestSetup(freshSetups)
    const best        = alignedNow ? bestRaw : null

    setBestSetup(best)
    setAligned(alignedNow)

    // ── Alert: fire only on new best setup or significant score improvement ──
    if (best && best.confidence >= 0.60) {
      const prev     = prevBestRef.current
      const bestKey  = `${best.symbol}:${best.direction}`
      const prevKey  = prev ? `${prev.symbol}:${prev.direction}` : null
      const isNew    = bestKey !== prevKey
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
      ? { symbol: best.symbol, direction: best.direction, score: best.score }
      : null
  }

  // ── Initialise simulators & seed initial market data ─────────────────────
  useEffect(() => {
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
  }, [])

  // ── Main 5-second engine loop ─────────────────────────────────────────────
  useEffect(() => {
    const id = setInterval(() => {
      if (!simsRef.current) return
      setMarketOpen(isMarketOpen())
      if (!isMarketOpen()) return
      for (const sym of SYMBOLS) simsRef.current[sym].next()
      engineRef.current()
    }, 5_000)
    return () => clearInterval(id)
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

  return { marketOpen, marketData, multiTFData, bestSetup, aligned, history, scanRunning, runScan, lastScanTime }
}
