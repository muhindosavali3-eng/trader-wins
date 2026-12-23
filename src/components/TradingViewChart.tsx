import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { ALL_SYMBOLS, TIMEFRAMES, TIMEZONE } from '../data/tradingData';
import { SymbolCode, TimeframeCode } from '../types/trading';

interface TradingViewWindow extends Window {
  TradingView?: {
    widget: new (options: Record<string, unknown>) => unknown;
  };
}

interface TradingViewChartProps {
  symbol: SymbolCode;
  timeframe: TimeframeCode;
}

const TV_SCRIPT_SRC = 'https://s3.tradingview.com/tv.js';

let tvScriptPromise: Promise<void> | null = null;

function loadTradingViewScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  const w = window as TradingViewWindow;
  if (w.TradingView && typeof w.TradingView.widget === 'function') {
    return Promise.resolve();
  }
  if (tvScriptPromise) return tvScriptPromise;

  tvScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${TV_SCRIPT_SRC}"]`);
    if (existing) {
      const checkTimer = window.setInterval(() => {
        if ((window as TradingViewWindow).TradingView?.widget) {
          window.clearInterval(checkTimer);
          resolve();
        }
      }, 100);
      window.setTimeout(() => {
        window.clearInterval(checkTimer);
        if ((window as TradingViewWindow).TradingView?.widget) {
          resolve();
        } else {
          tvScriptPromise = null;
          reject(new Error('Délai dépassé pour TradingView'));
        }
      }, 10000);
      return;
    }

    const script = document.createElement('script');
    script.src = TV_SCRIPT_SRC;
    script.async = true;
    script.type = 'text/javascript';

    const timeout = window.setTimeout(() => {
      tvScriptPromise = null;
      reject(new Error('Impossible de joindre TradingView'));
    }, 10000);

    script.onload = () => {
      window.clearTimeout(timeout);
      if ((window as TradingViewWindow).TradingView?.widget) {
        resolve();
      } else {
        tvScriptPromise = null;
        reject(new Error('Widget TradingView indisponible'));
      }
    };

    script.onerror = () => {
      window.clearTimeout(timeout);
      script.remove();
      tvScriptPromise = null;
      reject(new Error('Échec du chargement du script TradingView'));
    };

    document.head.appendChild(script);
  });

  return tvScriptPromise;
}

export function TradingViewChart({ symbol, timeframe }: TradingViewChartProps) {
  const reactId = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retryKey, setRetryKey] = useState(0);

  const symbolInfo = ALL_SYMBOLS.find((s) => s.code === symbol) ?? ALL_SYMBOLS[0];
  const timeframeInfo = TIMEFRAMES.find((t) => t.code === timeframe) ?? TIMEFRAMES[2];

  useEffect(() => {
    let cancelled = false;
    const host = containerRef.current;
    if (!host) return;

    host.innerHTML = '';
    const widgetId = `tv-chart-${reactId}-${symbol}-${timeframe}-${retryKey}`;
    const mountNode = document.createElement('div');
    mountNode.id = widgetId;
    mountNode.style.width = '100%';
    mountNode.style.height = '100%';
    host.appendChild(mountNode);

    setStatus('loading');

    loadTradingViewScript()
      .then(() => {
        if (cancelled) return;
        const tv = (window as TradingViewWindow).TradingView;
        if (!tv || typeof tv.widget !== 'function') {
          setStatus('error');
          return;
        }
        try {
          new tv.widget({
            autosize: true,
            symbol: symbolInfo.tvSymbol,
            interval: timeframeInfo.tvInterval,
            timezone: TIMEZONE,
            theme: 'dark',
            style: '1',
            locale: 'fr',
            toolbar_bg: '#0C1322',
            enable_publishing: false,
            hide_top_toolbar: false,
            hide_legend: false,
            save_image: false,
            backgroundColor: '#0C1322',
            gridColor: 'rgba(30, 43, 66, 0.55)',
            container_id: widgetId,
            allow_symbol_change: false,
          });
          setStatus('ready');
        } catch {
          if (!cancelled) setStatus('error');
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
      if (host) {
        host.innerHTML = '';
      }
    };
  }, [symbol, timeframe, retryKey, reactId, symbolInfo.tvSymbol, timeframeInfo.tvInterval]);

  const handleRetry = () => {
    tvScriptPromise = null;
    setRetryKey((k) => k + 1);
  };

  return (
    <div className="rounded-2xl bg-[#0C1322] border border-[#1E2B42] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[#1E2B42]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              status === 'error'
                ? 'bg-[#FF4D6A]'
                : 'bg-[#00E676] shadow-[0_0_8px_rgba(0,230,118,0.8)]'
            }`}
            aria-hidden="true"
          />
          <span className="font-display font-semibold text-sm sm:text-base text-white truncate">
            TradingView, En direct
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#8FA2BE] font-mono">
          <span className="text-white font-semibold">{symbolInfo.code}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#38BDF8] font-semibold">{timeframeInfo.code}</span>
          <span aria-hidden="true" className="hidden sm:inline">
            ·
          </span>
          <span className="hidden sm:inline">{TIMEZONE}</span>
        </div>
      </div>

      <div className="relative w-full h-[420px] lg:h-[540px] bg-[#0C1322]">
        <div ref={containerRef} className="w-full h-full" />

        {status === 'loading' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0C1322] text-center px-6 z-10">
            <div className="w-9 h-9 rounded-full border-2 border-[#1E2B42] border-t-[#00E676] animate-spin" />
            <p className="mt-3 text-sm font-medium text-white">
              Chargement du graphique {symbolInfo.code} ({timeframeInfo.code})...
            </p>
            <p className="mt-1 text-xs text-[#8FA2BE]">Connexion au flux TradingView en français</p>
          </div>
        )}

        {status === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0C1322] text-center px-6 z-10">
            <div className="w-12 h-12 rounded-2xl bg-[#FF4D6A]/15 border border-[#FF4D6A]/35 flex items-center justify-center text-[#FF4D6A]">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <p className="mt-4 font-display font-semibold text-base text-white">
              Le graphique TradingView n’a pas pu se charger
            </p>
            <p className="mt-1.5 text-sm text-[#8FA2BE] max-w-md">
              Vérifie ta connexion internet ou réessaie dans un instant.
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00E676] text-[#060A13] font-semibold text-sm hover:bg-[#19f08a] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Réessayer
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
