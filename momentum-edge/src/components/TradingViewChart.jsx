/**
 * TradingView Lightweight Charts Integration
 * Displays live NIFTY/BANKNIFTY/FINNIFTY with entry/SL/target zones
 */

import { useEffect, useRef } from 'react'
import { createChart, CrosshairMode } from 'lightweight-charts'

export function TradingViewChart({ symbol = 'NIFTY', candles = [], bestSetup = null, currentPrice = 0 }) {
  const chartContainerRef = useRef(null)
  const chartRef = useRef(null)
  const candleSeriesRef = useRef(null)
  const vwapSeriesRef = useRef(null)
  const entryLineRef = useRef(null)
  const slLineRef = useRef(null)
  const targetLineRef = useRef(null)

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return

    // Create chart
    const chart = createChart(chartContainerRef.current, {
      layout: { background: { color: '#1e1e2e' }, textColor: '#d4af37' },
      width: chartContainerRef.current.clientWidth,
      height: 400,
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
      },
      crosshair: {
        mode: CrosshairMode.Normal,
      },
    })

    chartRef.current = chart

    // Add candle series
    const candleSeries = chart.addCandlestickSeries({
      upColor: '#26a69a',
      downColor: '#ef5350',
      borderUpColor: '#26a69a',
      borderDownColor: '#ef5350',
      wickUpColor: '#26a69a',
      wickDownColor: '#ef5350',
    })
    candleSeriesRef.current = candleSeries

    // Add VWAP line
    const vwapSeries = chart.addLineSeries({
      color: '#ffd700',
      lineWidth: 2,
      title: 'VWAP',
    })
    vwapSeriesRef.current = vwapSeries

    // Fit content
    chart.timeScale().fitContent()

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth,
        })
      }
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Update candle data
  useEffect(() => {
    if (!candleSeriesRef.current || !vwapSeriesRef.current || candles.length === 0) return

    // Filter last 50 candles for display
    const displayCandles = candles.slice(-50)

    // Prepare data
    const candleData = displayCandles.map(candle => ({
      time: Math.floor(candle.time / 1000), // Convert to seconds
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close,
    }))

    // Calculate VWAP (simplified: average price)
    const vwapData = displayCandles.map((candle, idx) => {
      const prevCandles = displayCandles.slice(0, idx + 1)
      const sumPriceVolume = prevCandles.reduce((sum, c) => sum + (c.close * (c.volume || 1)), 0)
      const sumVolume = prevCandles.reduce((sum, c) => sum + (c.volume || 1), 0)
      return {
        time: Math.floor(candle.time / 1000),
        value: sumVolume > 0 ? sumPriceVolume / sumVolume : candle.close,
      }
    })

    // Set data
    candleSeriesRef.current.setData(candleData)
    vwapSeriesRef.current.setData(vwapData)

    chartRef.current?.timeScale().fitContent()
  }, [candles])

  // Draw entry/SL/target lines
  useEffect(() => {
    if (!chartRef.current || !bestSetup) {
      // Clear lines if no trade
      if (entryLineRef.current) entryLineRef.current.remove?.()
      if (slLineRef.current) slLineRef.current.remove?.()
      if (targetLineRef.current) targetLineRef.current.remove?.()
      return
    }

    const entryPrice = parseFloat(bestSetup.tradePlan?.entry || 0)
    const slPrice = parseFloat(bestSetup.tradePlan?.stopLoss || 0)
    const targetPrice = parseFloat(bestSetup.tradePlan?.target || 0)

    if (entryPrice === 0) return

    // Remove old lines
    if (entryLineRef.current) entryLineRef.current.remove?.()
    if (slLineRef.current) slLineRef.current.remove?.()
    if (targetLineRef.current) targetLineRef.current.remove?.()

    // Add entry line
    const entrySeries = chartRef.current.addLineSeries({
      color: '#00ff00',
      lineWidth: 2,
      lineStyle: 1, // dashed
      title: `Entry: ${entryPrice}`,
    })
    entrySeries.setData([
      { time: Math.floor(Date.now() / 1000 / 60) * 60, value: entryPrice },
    ])
    entryLineRef.current = entrySeries

    // Add SL line
    if (slPrice > 0) {
      const slSeries = chartRef.current.addLineSeries({
        color: '#ff0000',
        lineWidth: 2,
        lineStyle: 1, // dashed
        title: `SL: ${slPrice}`,
      })
      slSeries.setData([
        { time: Math.floor(Date.now() / 1000 / 60) * 60, value: slPrice },
      ])
      slLineRef.current = slSeries
    }

    // Add target line
    if (targetPrice > 0) {
      const targetSeries = chartRef.current.addLineSeries({
        color: '#0099ff',
        lineWidth: 2,
        lineStyle: 1, // dashed
        title: `Target: ${targetPrice}`,
      })
      targetSeries.setData([
        { time: Math.floor(Date.now() / 1000 / 60) * 60, value: targetPrice },
      ])
      targetLineRef.current = targetSeries
    }
  }, [bestSetup])

  return (
    <div className="bg-gray-900 rounded-lg p-4 mb-6 border border-gray-700">
      <div className="flex justify-between items-center mb-3">
        <h2 className="text-lg font-bold text-yellow-400">
          📈 {symbol} Live Chart
        </h2>
        <div className="text-sm text-gray-400">
          Current: <span className="text-white font-bold">{currentPrice.toFixed(2)}</span>
        </div>
      </div>

      {/* Chart Container */}
      <div ref={chartContainerRef} className="w-full rounded border border-gray-700" />

      {/* Legend */}
      <div className="mt-3 flex gap-6 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-yellow-400 rounded"></div>
          <span>VWAP</span>
        </div>
        {bestSetup && (
          <>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-400 rounded"></div>
              <span>Entry: {bestSetup.tradePlan?.entry}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-500 rounded"></div>
              <span>SL: {bestSetup.tradePlan?.stopLoss}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-400 rounded"></div>
              <span>Target: {bestSetup.tradePlan?.target}</span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
