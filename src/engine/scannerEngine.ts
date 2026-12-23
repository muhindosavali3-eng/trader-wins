import { BrokerId, NewsEvent, SymbolCode, TimeframeCode } from '../types/trading';
export { DERIV_APP_ID } from '../data/tradingData';
export type { NewsEvent };

export interface Candle {
  time: number; // Unix timestamp in seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface ScannerInput {
  broker: BrokerId;
  symbol: SymbolCode;
  timeframe: TimeframeCode;
  candles: Candle[];
  newsEvents: NewsEvent[];
}

export interface ScannerEngineState {
  readonly locked: true;
  readonly reason: string;
}

export const SCANNER_ENGINE_STATE: ScannerEngineState = {
  locked: true,
  reason:
    "En attente de la stratégie. Le scan manuel et le scan automatique seront activés après l'ajout des règles.",
};

/**
 * Analyse technique en attente des règles de stratégie.
 * Ne contient volontairement aucun indicateur (RSI, MACD, EMA) ni logique d'entrée
 * et retourne toujours null tant que le moteur est verrouillé.
 */
export function analyzeMarket(_input: ScannerInput): null {
  if (SCANNER_ENGINE_STATE.locked) {
    return null;
  }
  return null;
}
