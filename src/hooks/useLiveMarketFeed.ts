import { useEffect, useRef, useState } from 'react';
import {
  ALL_SYMBOLS,
  BINANCE_REST_BASE,
  BINANCE_WS_BASE,
  DERIV_WS_URL,
  TIMEFRAMES,
} from '../data/tradingData';
import { Candle } from '../engine/scannerEngine';
import { BrokerId, LiveFeedStatus, SymbolCode, TimeframeCode } from '../types/trading';
import { formatClockHMS } from '../utils/formatters';

export interface LiveMarketFeedState {
  status: LiveFeedStatus;
  lastPrice: number | null;
  lastUpdated: string | null;
  errorMessage: string | null;
  candleCount: number;
  candles: Candle[];
}

interface BinanceKlinePayload {
  e?: string;
  k?: {
    t: number;
    o: string;
    h: string;
    l: string;
    c: string;
    v: string;
  };
}

interface DerivCandleRaw {
  epoch: number;
  open: number | string;
  high: number | string;
  low: number | string;
  close: number | string;
}

interface DerivResponsePayload {
  msg_type?: string;
  error?: { message?: string };
  candles?: DerivCandleRaw[];
  ohlc?: {
    epoch: number | string;
    open_time: number | string;
    open: number | string;
    high: number | string;
    low: number | string;
    close: number | string;
  };
}

function upsertCandle(list: Candle[], next: Candle): Candle[] {
  const copy = list.slice();
  const lastIdx = copy.length - 1;
  if (lastIdx >= 0 && copy[lastIdx].time === next.time) {
    copy[lastIdx] = next;
  } else {
    copy.push(next);
    if (copy.length > 250) {
      copy.shift();
    }
  }
  return copy;
}

/**
 * Flux de prix en lecture seule (aucune génération de signal).
 * - Binance : historique via API REST publique /api/v3/klines puis WebSocket public @kline_.
 * - Deriv   : WebSocket public ticks_history (candles, count 200, subscribe 1) sans token.
 * Ferme et reconnecte proprement à chaque changement de broker, symbole ou période.
 */
export function useLiveMarketFeed(
  broker: BrokerId,
  symbol: SymbolCode,
  timeframe: TimeframeCode
): LiveMarketFeedState {
  const [state, setState] = useState<LiveMarketFeedState>({
    status: 'connecting',
    lastPrice: null,
    lastUpdated: null,
    errorMessage: null,
    candleCount: 0,
    candles: [],
  });

  const wsRef = useRef<WebSocket | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let active = true;

    const cleanupPrevious = () => {
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
      if (wsRef.current) {
        const oldWs = wsRef.current;
        wsRef.current = null;
        oldWs.onopen = null;
        oldWs.onmessage = null;
        oldWs.onerror = null;
        oldWs.onclose = null;
        try {
          if (
            oldWs.readyState === WebSocket.OPEN ||
            oldWs.readyState === WebSocket.CONNECTING
          ) {
            oldWs.close();
          }
        } catch {
          // Ignore close errors
        }
      }
    };

    cleanupPrevious();

    const symbolInfo = ALL_SYMBOLS.find((s) => s.code === symbol && s.broker === broker);
    const tfInfo = TIMEFRAMES.find((t) => t.code === timeframe) ?? TIMEFRAMES[2];

    if (!symbolInfo) {
      return;
    }

    setState({
      status: 'connecting',
      lastPrice: null,
      lastUpdated: null,
      errorMessage: null,
      candleCount: 0,
      candles: [],
    });

    if (broker === 'binance') {
      const controller = new AbortController();
      abortRef.current = controller;
      const interval = tfInfo.binanceInterval;
      let loadedCandles: Candle[] = [];

      const connectBinanceWs = () => {
        if (!active) return;
        const streamName = `${symbolInfo.code.toLowerCase()}@kline_${interval}`;
        let ws: WebSocket;
        try {
          ws = new WebSocket(`${BINANCE_WS_BASE}/${streamName}`);
        } catch {
          if (active) {
            setState((prev) => ({
              ...prev,
              status: 'error',
              errorMessage: 'Impossible d’ouvrir le flux WebSocket Binance.',
            }));
          }
          return;
        }
        wsRef.current = ws;

        ws.onmessage = (event) => {
          if (!active) return;
          try {
            const payload = JSON.parse(String(event.data)) as BinanceKlinePayload;
            if (!payload.k) return;
            const candle: Candle = {
              time: Math.floor(payload.k.t / 1000),
              open: Number(payload.k.o),
              high: Number(payload.k.h),
              low: Number(payload.k.l),
              close: Number(payload.k.c),
              volume: Number(payload.k.v),
            };
            loadedCandles = upsertCandle(loadedCandles, candle);
            setState({
              status: 'live',
              lastPrice: candle.close,
              lastUpdated: formatClockHMS(new Date()),
              errorMessage: null,
              candleCount: loadedCandles.length,
              candles: loadedCandles,
            });
          } catch {
            // Ignore malformed message
          }
        };

        ws.onerror = () => {
          if (!active) return;
          setState((prev) => ({
            ...prev,
            status: 'error',
            errorMessage: 'Erreur de connexion au WebSocket public Binance.',
          }));
        };

        ws.onclose = () => {
          if (!active) return;
          setState((prev) =>
            prev.status === 'live'
              ? {
                  ...prev,
                  status: 'error',
                  errorMessage: 'Flux WebSocket Binance interrompu.',
                }
              : prev
          );
        };
      };

      const historyUrl = `${BINANCE_REST_BASE}/klines?symbol=${symbolInfo.code}&interval=${interval}&limit=200`;

      fetch(historyUrl, { signal: controller.signal })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json() as Promise<Array<[number, string, string, string, string, string]>>;
        })
        .then((rows) => {
          if (!active) return;
          loadedCandles = rows.map((r) => ({
            time: Math.floor(r[0] / 1000),
            open: Number(r[1]),
            high: Number(r[2]),
            low: Number(r[3]),
            close: Number(r[4]),
            volume: Number(r[5]),
          }));
          const lastClose =
            loadedCandles.length > 0 ? loadedCandles[loadedCandles.length - 1].close : null;
          setState({
            status: 'connecting',
            lastPrice: lastClose,
            lastUpdated: lastClose !== null ? formatClockHMS(new Date()) : null,
            errorMessage: null,
            candleCount: loadedCandles.length,
            candles: loadedCandles,
          });
          connectBinanceWs();
        })
        .catch((err: unknown) => {
          if (!active) return;
          if (err instanceof DOMException && err.name === 'AbortError') return;
          // Try WebSocket directly even if REST history fails
          setState((prev) => ({
            ...prev,
            status: 'connecting',
            errorMessage: null,
          }));
          connectBinanceWs();
        });
    } else {
      // Deriv public WebSocket (no token)
      const derivSymbol = symbolInfo.derivSymbol;
      if (!derivSymbol) {
        setState({
          status: 'error',
          lastPrice: null,
          lastUpdated: null,
          errorMessage: 'Symbole Deriv non configuré.',
          candleCount: 0,
          candles: [],
        });
        return;
      }

      let ws: WebSocket;
      try {
        ws = new WebSocket(DERIV_WS_URL);
      } catch {
        setState({
          status: 'error',
          lastPrice: null,
          lastUpdated: null,
          errorMessage: 'Impossible d’ouvrir le flux WebSocket Deriv.',
          candleCount: 0,
          candles: [],
        });
        return;
      }

      wsRef.current = ws;
      let loadedCandles: Candle[] = [];

      ws.onopen = () => {
        if (!active) return;
        const req = {
          ticks_history: derivSymbol,
          style: 'candles',
          count: 200,
          end: 'latest',
          subscribe: 1,
          granularity: tfInfo.derivGranularity,
        };
        try {
          ws.send(JSON.stringify(req));
        } catch {
          if (active) {
            setState((prev) => ({
              ...prev,
              status: 'error',
              errorMessage: 'Échec de la souscription au flux Deriv.',
            }));
          }
        }
      };

      ws.onmessage = (event) => {
        if (!active) return;
        try {
          const payload = JSON.parse(String(event.data)) as DerivResponsePayload;
          if (payload.error) {
            setState((prev) => ({
              ...prev,
              status: 'error',
              errorMessage: payload.error?.message || 'Flux Deriv indisponible pour ce symbole.',
            }));
            return;
          }

          if (Array.isArray(payload.candles)) {
            loadedCandles = payload.candles.map((c) => ({
              time: Number(c.epoch),
              open: Number(c.open),
              high: Number(c.high),
              low: Number(c.low),
              close: Number(c.close),
            }));
            const lastClose =
              loadedCandles.length > 0 ? loadedCandles[loadedCandles.length - 1].close : null;
            setState({
              status: 'live',
              lastPrice: lastClose,
              lastUpdated: lastClose !== null ? formatClockHMS(new Date()) : null,
              errorMessage: null,
              candleCount: loadedCandles.length,
              candles: loadedCandles,
            });
          } else if (payload.ohlc) {
            const o = payload.ohlc;
            const candle: Candle = {
              time: Number(o.open_time || o.epoch),
              open: Number(o.open),
              high: Number(o.high),
              low: Number(o.low),
              close: Number(o.close),
            };
            loadedCandles = upsertCandle(loadedCandles, candle);
            setState({
              status: 'live',
              lastPrice: candle.close,
              lastUpdated: formatClockHMS(new Date()),
              errorMessage: null,
              candleCount: loadedCandles.length,
              candles: loadedCandles,
            });
          }
        } catch {
          // Ignore malformed packet
        }
      };

      ws.onerror = () => {
        if (!active) return;
        setState((prev) => ({
          ...prev,
          status: 'error',
          errorMessage: 'Erreur de connexion au WebSocket public Deriv.',
        }));
      };

      ws.onclose = () => {
        if (!active) return;
        setState((prev) =>
          prev.status === 'live'
            ? {
                ...prev,
                status: 'error',
                errorMessage: 'Flux WebSocket Deriv fermé.',
              }
            : prev
        );
      };
    }

    return () => {
      active = false;
      cleanupPrevious();
    };
  }, [broker, symbol, timeframe]);

  return state;
}
