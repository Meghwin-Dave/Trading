// Static reference data — dynamic values now come from strategyEngine + candleSimulator

export const SYMBOLS = ['NIFTY', 'BANKNIFTY', 'FINNIFTY']

/** Seed prices for CandleSimulator initialisation */
export const BASE_PRICES = {
  NIFTY:     22450,
  BANKNIFTY: 48200,
  FINNIFTY:  21300,
}

export const SYMBOL_META = {
  NIFTY:     { fullName: 'NIFTY 50',          exchange: 'NSE', lotSize: 50 },
  BANKNIFTY: { fullName: 'NIFTY BANK',         exchange: 'NSE', lotSize: 15 },
  FINNIFTY:  { fullName: 'NIFTY FIN SERVICE',  exchange: 'NSE', lotSize: 40 },
}
