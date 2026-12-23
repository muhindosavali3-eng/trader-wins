import {
  BinanceAccountMetrics,
  BrokerId,
  BrokerInfo,
  DerivAccountMetrics,
  SymbolInfo,
  TimeframeInfo,
} from '../types/trading';

/**
 * Identifiant d'application public Deriv pour le WebSocket en lecture seule.
 * Facile à modifier si tu crées ton propre app_id sur api.deriv.com.
 */
export const DERIV_APP_ID = '1089';

export const DERIV_WS_URL = `wss://ws.derivws.com/websockets/v3?app_id=${DERIV_APP_ID}`;
export const BINANCE_REST_BASE = 'https://api.binance.com/api/v3';
export const BINANCE_WS_BASE = 'wss://stream.binance.com:9443/ws';

export const TIMEZONE = 'Africa/Lubumbashi';

export const BROKERS: BrokerInfo[] = [
  {
    id: 'deriv',
    name: 'Deriv',
    initials: 'DR',
    platformLabel: 'MetaTrader 5',
    currency: 'USD',
    badgeColor: 'bg-rose-500/20 border-rose-500/45',
    badgeTextColor: 'text-rose-300',
    description: 'Forex & Métaux sur MT5 (USD)',
    servers: ['Deriv-Demo', 'Deriv-Server', 'Deriv-Server-02'],
  },
  {
    id: 'binance',
    name: 'Binance',
    initials: 'BN',
    platformLabel: 'Spot & Futures',
    currency: 'USDT',
    badgeColor: 'bg-amber-400/20 border-amber-400/45',
    badgeTextColor: 'text-amber-300',
    description: 'Crypto Spot & Futures (USDT)',
  },
];

export const DERIV_SYMBOLS: SymbolInfo[] = [
  {
    code: 'XAUUSD',
    broker: 'deriv',
    name: 'Or / Dollar US',
    category: 'Métaux',
    tvSymbol: 'OANDA:XAUUSD',
    derivSymbol: 'frxXAUUSD',
    decimals: 2,
  },
  {
    code: 'EURUSD',
    broker: 'deriv',
    name: 'Euro / Dollar US',
    category: 'Forex',
    tvSymbol: 'FX:EURUSD',
    derivSymbol: 'frxEURUSD',
    decimals: 5,
  },
  {
    code: 'GBPUSD',
    broker: 'deriv',
    name: 'Livre / Dollar US',
    category: 'Forex',
    tvSymbol: 'FX:GBPUSD',
    derivSymbol: 'frxGBPUSD',
    decimals: 5,
  },
  {
    code: 'USDJPY',
    broker: 'deriv',
    name: 'Dollar US / Yen',
    category: 'Forex',
    tvSymbol: 'FX:USDJPY',
    derivSymbol: 'frxUSDJPY',
    decimals: 3,
  },
];

export const BINANCE_SYMBOLS: SymbolInfo[] = [
  {
    code: 'BTCUSDT',
    broker: 'binance',
    name: 'Bitcoin / Tether',
    category: 'Crypto',
    tvSymbol: 'BINANCE:BTCUSDT',
    decimals: 2,
  },
  {
    code: 'ETHUSDT',
    broker: 'binance',
    name: 'Ethereum / Tether',
    category: 'Crypto',
    tvSymbol: 'BINANCE:ETHUSDT',
    decimals: 2,
  },
  {
    code: 'SOLUSDT',
    broker: 'binance',
    name: 'Solana / Tether',
    category: 'Crypto',
    tvSymbol: 'BINANCE:SOLUSDT',
    decimals: 2,
  },
  {
    code: 'BNBUSDT',
    broker: 'binance',
    name: 'BNB / Tether',
    category: 'Crypto',
    tvSymbol: 'BINANCE:BNBUSDT',
    decimals: 2,
  },
];

export const ALL_SYMBOLS: SymbolInfo[] = [...DERIV_SYMBOLS, ...BINANCE_SYMBOLS];

export function getSymbolsForBroker(brokerId: BrokerId): SymbolInfo[] {
  return brokerId === 'binance' ? BINANCE_SYMBOLS : DERIV_SYMBOLS;
}

export const TIMEFRAMES: TimeframeInfo[] = [
  {
    code: 'M1',
    label: '1 min',
    tvInterval: '1',
    binanceInterval: '1m',
    derivGranularity: 60,
  },
  {
    code: 'M5',
    label: '5 min',
    tvInterval: '5',
    binanceInterval: '5m',
    derivGranularity: 300,
  },
  {
    code: 'M15',
    label: '15 min',
    tvInterval: '15',
    binanceInterval: '15m',
    derivGranularity: 900,
  },
  {
    code: 'H1',
    label: '1 heure',
    tvInterval: '60',
    binanceInterval: '1h',
    derivGranularity: 3600,
  },
  {
    code: 'H4',
    label: '4 heures',
    tvInterval: '240',
    binanceInterval: '4h',
    derivGranularity: 14400,
  },
  {
    code: 'D1',
    label: 'Journalier',
    tvInterval: 'D',
    binanceInterval: '1d',
    derivGranularity: 86400,
  },
];

export const DEMO_DERIV_METRICS: DerivAccountMetrics = {
  balance: 10000.0,
  equity: 10000.0,
  freeMargin: 10000.0,
  leverage: '1:500',
  currency: 'USD',
};

export const DEMO_BINANCE_METRICS: BinanceAccountMetrics = {
  totalBalance: 5000.0,
  available: 4250.0,
  inPosition: 750.0,
  currency: 'USDT',
};

export const PERFORMANCE_SPARKLINE: number[] = [
  10000, 10000, 10000, 10000, 10000, 10000,
];
