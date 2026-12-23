import { Activity, AlertTriangle, Camera, Lock, Radar, Upload } from 'lucide-react';
import { AiBrainCard } from '../components/AiBrainCard';
import { EconomicCalendar } from '../components/EconomicCalendar';
import { SignalCard } from '../components/SignalCard';
import { TradingViewChart } from '../components/TradingViewChart';
import { useAppState } from '../context/AppContext';
import { getSymbolsForBroker, TIMEFRAMES } from '../data/tradingData';
import { useLiveMarketFeed } from '../hooks/useLiveMarketFeed';
import { formatPriceBySymbol } from '../utils/formatters';

export function Scanner() {
  const {
    selectedBrokerId,
    selectedBrokerLabel,
    selectedSymbol,
    setSelectedSymbol,
    selectedTimeframe,
    setSelectedTimeframe,
  } = useAppState();

  const symbols = getSymbolsForBroker(selectedBrokerId);
  const feed = useLiveMarketFeed(selectedBrokerId, selectedSymbol, selectedTimeframe);

  return (
    <div className="space-y-6 pb-24 lg:pb-10">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-[#1E2B42]">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
            Scanner
          </h1>
          <p className="text-sm text-[#8FA2BE] mt-1">
            Graphique en direct ({selectedBrokerLabel}) et news économiques
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8FA2BE]">
          <Lock className="w-3.5 h-3.5" />
          Analyse en attente de la stratégie
        </span>
      </header>

      {/* Symbol & Timeframe Selectors */}
      <section className="rounded-2xl bg-[#0C1322] border border-[#1E2B42] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold text-[#8FA2BE] mb-2">
              Symbole ({selectedBrokerLabel})
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {symbols.map((s) => {
                const active = selectedSymbol === s.code;
                return (
                  <button
                    key={s.code}
                    type="button"
                    onClick={() => setSelectedSymbol(s.code)}
                    className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-mono font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                        : 'bg-[#111B2E] border-[#1E2B42] text-[#8FA2BE] hover:text-white hover:border-[#2A3C59]'
                    }`}
                  >
                    {s.code}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6">
            <p className="text-xs font-semibold text-[#8FA2BE] mb-2">Période</p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {TIMEFRAMES.map((tf) => {
                const active = selectedTimeframe === tf.code;
                return (
                  <button
                    key={tf.code}
                    type="button"
                    onClick={() => setSelectedTimeframe(tf.code)}
                    className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-mono font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#00E676]/15 border-[#00E676] text-[#00E676]'
                        : 'bg-[#111B2E] border-[#1E2B42] text-[#8FA2BE] hover:text-white hover:border-[#2A3C59]'
                    }`}
                  >
                    {tf.code}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Live TradingView Chart */}
      <TradingViewChart symbol={selectedSymbol} timeframe={selectedTimeframe} />

      {/* Read-only Live Broker Price Feed Status Bar */}
      <section
        aria-live="polite"
        className="rounded-2xl bg-[#0C1322] border border-[#1E2B42] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              feed.status === 'live'
                ? 'bg-[#00E676] shadow-[0_0_8px_rgba(0,230,118,0.85)]'
                : feed.status === 'connecting'
                ? 'bg-[#F59E0B] animate-pulse'
                : 'bg-[#FF4D6A]'
            }`}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap text-xs sm:text-sm">
              <Activity className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
              <span className="font-semibold text-white">
                Flux {selectedBrokerLabel} :
              </span>
              <span
                className={`font-semibold ${
                  feed.status === 'live'
                    ? 'text-[#00E676]'
                    : feed.status === 'connecting'
                    ? 'text-[#F59E0B]'
                    : 'text-[#FF4D6A]'
                }`}
              >
                {feed.status === 'live'
                  ? 'En direct'
                  : feed.status === 'connecting'
                  ? 'Connexion'
                  : 'Erreur'}
              </span>
              {feed.candleCount > 0 && (
                <span className="text-xs text-[#8FA2BE] font-mono tabular-nums">
                  · {feed.candleCount} bougies en lecture seule
                </span>
              )}
            </div>

            {feed.status === 'error' && feed.errorMessage && (
              <p className="mt-1 text-xs text-[#FF8A9D] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {feed.errorMessage}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-5 shrink-0 border-t sm:border-t-0 pt-2.5 sm:pt-0 border-[#1E2B42]">
          <div>
            <p className="text-[11px] text-[#8FA2BE]">Dernier prix ({selectedSymbol})</p>
            <p className="font-mono font-bold text-base text-white tabular-nums">
              {feed.lastPrice !== null
                ? formatPriceBySymbol(selectedSymbol, feed.lastPrice)
                : '—'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-[#8FA2BE]">Mise à jour</p>
            <p className="font-mono font-semibold text-sm text-[#38BDF8] tabular-nums">
              {feed.lastUpdated ?? '—'}
            </p>
          </div>
        </div>
      </section>

      {/* AI Brain (Groq) Card */}
      <AiBrainCard />

      {/* Locked Scanner Status Card */}
      <SignalCard />

      {/* Locked Scanner Controls (Manual, Auto, Screenshot) */}
      <section className="rounded-2xl bg-[#0C1322] border border-[#1E2B42] p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* Disabled Manual Scan Button */}
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="w-full py-4 px-5 rounded-2xl bg-[#111B2E] border border-[#2A3C59] text-[#64748B] font-display font-bold text-base flex items-center justify-center gap-2.5 cursor-not-allowed opacity-75"
          >
            <Lock className="w-5 h-5" />
            Lancer le scan
          </button>

          {/* Disabled Auto Scan Switch */}
          <div className="flex items-center justify-between gap-4 px-5 py-3.5 rounded-2xl bg-[#111B2E] border border-[#2A3C59] opacity-75">
            <div className="flex items-center gap-3 min-w-0">
              <Radar className="w-5 h-5 text-[#64748B] shrink-0" />
              <div className="min-w-0">
                <p className="font-display font-semibold text-sm text-[#94A3B8] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  Scan automatique
                </p>
                <p className="text-xs text-[#64748B]">Verrouillé · OFF</p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked="false"
              aria-label="Scan automatique verrouillé"
              disabled
              className="relative w-14 h-8 rounded-full bg-[#080E1A] border border-[#2A3C59] flex items-center px-1 cursor-not-allowed shrink-0"
            >
              <span className="w-6 h-6 rounded-full bg-[#475569] flex items-center justify-center text-[#060A13]">
                <Lock className="w-3 h-3" />
              </span>
            </button>
          </div>
        </div>

        {/* Disabled Screenshot Import Control */}
        <div className="p-4 rounded-xl border border-dashed border-[#2A3C59] bg-[#080E1A]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 opacity-70">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#111B2E] border border-[#2A3C59] flex items-center justify-center text-[#64748B] shrink-0">
              <Camera className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#94A3B8] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                Capture d’écran (désactivée)
              </p>
              <p className="text-xs text-[#64748B]">
                L’import et l’analyse de capture sont verrouillés en attendant la stratégie.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#111B2E] border border-[#2A3C59] text-xs font-semibold text-[#64748B] cursor-not-allowed shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            Importer une capture
          </button>
        </div>
      </section>

      {/* Structured Economic News (EUR/USD High impact, today only) */}
      <div className="pt-2">
        <EconomicCalendar />
      </div>
    </div>
  );
}
