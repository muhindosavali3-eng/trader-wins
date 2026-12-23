export type AppPage = 'accueil' | 'broker' | 'scanner';

export type BrokerId = 'deriv' | 'binance';

export type DerivAccountType = 'demo' | 'real';
export type BinanceMarketType = 'spot' | 'futures';
export type BinanceEnvironment = 'testnet' | 'real';

export type TimeframeCode = 'M1' | 'M5' | 'M15' | 'H1' | 'H4' | 'D1';

export type SymbolCode =
  | 'XAUUSD'
  | 'EURUSD'
  | 'GBPUSD'
  | 'USDJPY'
  | 'BTCUSDT'
  | 'ETHUSDT'
  | 'SOLUSDT'
  | 'BNBUSDT';

export type LiveFeedStatus = 'connecting' | 'live' | 'error';

export interface BrokerInfo {
  id: BrokerId;
  name: string;
  initials: string;
  platformLabel: string;
  currency: 'USD' | 'USDT';
  badgeColor: string;
  badgeTextColor: string;
  description: string;
  servers?: string[];
}

export interface SymbolInfo {
  code: SymbolCode;
  broker: BrokerId;
  name: string;
  category: string;
  tvSymbol: string;
  derivSymbol?: string;
  decimals: number;
}

export interface TimeframeInfo {
  code: TimeframeCode;
  label: string;
  tvInterval: string;
  binanceInterval: string;
  derivGranularity: number;
}

export interface NewsEvent {
  id: string;
  title: string;
  country: 'EUR' | 'USD';
  date: string;
  timestampMs: number;
  impact: 'High';
  forecast?: string;
  previous?: string;
}

export interface DerivAccountMetrics {
  balance: number;
  equity: number;
  freeMargin: number;
  leverage: string;
  currency: 'USD';
}

export interface BinanceAccountMetrics {
  totalBalance: number;
  available: number;
  inPosition: number;
  currency: 'USDT';
}
