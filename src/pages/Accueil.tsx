import { BrainCircuit, Building2, Lock, ScanLine, Wallet } from 'lucide-react';
import { SignalCard } from '../components/SignalCard';
import { useAppState } from '../context/AppContext';
import { formatCurrency } from '../utils/formatters';

export function Accueil() {
  const {
    selectedBrokerId,
    selectedBrokerLabel,
    isConnected,
    derivAccountType,
    derivMetrics,
    binanceMarketType,
    binanceEnvironment,
    binanceMetrics,
    highImpactNewsToday,
    aiStatus,
    setActivePage,
  } = useAppState();

  const isDeriv = selectedBrokerId === 'deriv';
  const connectionMode = isDeriv
    ? derivAccountType === 'demo'
      ? 'Démo'
      : 'Réel'
    : `${binanceMarketType === 'spot' ? 'Spot' : 'Futures'} · ${
        binanceEnvironment === 'testnet' ? 'Testnet' : 'Réel'
      }`;

  return (
    <div className="space-y-6 pb-24 lg:pb-10">
      {/* Top Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#1E2B42]">
        <div className="flex items-center gap-3">
          <div className="lg:hidden w-10 h-10 rounded-xl bg-[#00E676]/15 border border-[#00E676]/40 flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5 text-[#00E676]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 17l5-5 4 4 9-9" />
              <path d="M16 7h5v5" />
            </svg>
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
              TradeBot Pro
            </h1>
            <p className="text-xs sm:text-sm text-[#8FA2BE] mt-0.5">
              Terminal de trading · Deriv &amp; Binance
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActivePage('scanner')}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0C1322] border border-[#1E2B42] hover:border-[#38BDF8]/50 transition-colors cursor-pointer"
          >
            <BrainCircuit
              className={`w-4 h-4 shrink-0 ${
                aiStatus.configured && aiStatus.connectionState !== 'error'
                  ? 'text-[#00E676]'
                  : 'text-[#8FA2BE]'
              }`}
            />
            <span className="text-xs font-medium text-[#8FA2BE] whitespace-nowrap">
              Cerveau IA :
            </span>
            <span
              className={`text-xs font-semibold whitespace-nowrap ${
                aiStatus.connectionState === 'connected' || aiStatus.configured
                  ? 'text-[#00E676]'
                  : aiStatus.connectionState === 'loading'
                  ? 'text-[#8FA2BE]'
                  : 'text-[#F59E0B]'
              }`}
            >
              {aiStatus.connectionState === 'loading'
                ? '...'
                : aiStatus.configured
                ? 'Connecté'
                : 'Non configuré'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActivePage('broker')}
            className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#0C1322] border border-[#1E2B42] hover:border-[#2A3C59] transition-colors cursor-pointer"
          >
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                isConnected
                  ? 'bg-[#00E676] shadow-[0_0_10px_rgba(0,230,118,0.85)]'
                  : 'bg-[#FF4D6A] shadow-[0_0_10px_rgba(255,77,106,0.75)]'
              }`}
              aria-hidden="true"
            />
            <span className="text-sm font-semibold text-white whitespace-nowrap">
              {selectedBrokerLabel}
            </span>
            <span className="text-xs text-[#8FA2BE]" aria-hidden="true">
              ·
            </span>
            <span
              className={`text-xs font-medium whitespace-nowrap ${
                isConnected ? 'text-[#00E676]' : 'text-[#FF4D6A]'
              }`}
            >
              {isConnected ? `Connecté (${connectionMode})` : 'Déconnecté'}
            </span>
          </button>
        </div>
      </header>

      {/* Main Grid: Broker Account Card + Scanner Lock Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 xl:col-span-8 rounded-2xl bg-[#0C1322] border border-[#1E2B42] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm text-[#8FA2BE]">
                <Wallet className="w-4 h-4 text-[#38BDF8]" />
                <span>
                  {selectedBrokerLabel} ({isDeriv ? 'USD' : 'USDT'})
                </span>
              </div>
              <span
                className={`text-xs font-semibold ${
                  isConnected ? 'text-[#00E676]' : 'text-[#8FA2BE]'
                }`}
              >
                {isConnected ? 'Compte connecté (simulation)' : 'Non connecté'}
              </span>
            </div>

            {isConnected ? (
              isDeriv ? (
                <>
                  <div className="mt-4">
                    <p className="text-xs text-[#8FA2BE]">Solde</p>
                    <p className="font-mono font-bold text-3xl sm:text-4xl text-white tabular-nums tracking-tight mt-1">
                      {formatCurrency(derivMetrics.balance, 'USD')}
                    </p>
                  </div>
                  <div className="mt-5 grid grid-cols-3 gap-3 sm:gap-4 pt-4 border-t border-[#1E2B42]">
                    <div>
                      <p className="text-xs text-[#8FA2BE]">Equity</p>
                      <p className="font-mono font-semibold text-base sm:text-lg text-white tabular-nums mt-0.5">
                        {formatCurrency(derivMetrics.equity, 'USD')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#8FA2BE]">Marge libre</p>
                      <p className="font-mono font-semibold text-base sm:text-lg text-[#38BDF8] tabular-nums mt-0.5">
                        {formatCurrency(derivMetrics.freeMargin, 'USD')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#8FA2BE]">Levier</p>
                      <p className="font-mono font-semibold text-base sm:text-lg text-white tabular-nums mt-0.5">
                        {derivMetrics.leverage}
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="mt-4">
                    <p className="text-xs text-[#8FA2BE]">Solde total</p>
                    <p className="font-mono font-bold text-3xl sm:text-4xl text-white tabular-nums tracking-tight mt-1">
                      {formatCurrency(binanceMetrics.totalBalance, 'USDT')}
                    </p>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-4 pt-4 border-t border-[#1E2B42]">
                    <div>
                      <p className="text-xs text-[#8FA2BE]">Disponible</p>
                      <p className="font-mono font-semibold text-lg sm:text-xl text-[#00E676] tabular-nums mt-0.5">
                        {formatCurrency(binanceMetrics.available, 'USDT')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#8FA2BE]">En position</p>
                      <p className="font-mono font-semibold text-lg sm:text-xl text-[#38BDF8] tabular-nums mt-0.5">
                        {formatCurrency(binanceMetrics.inPosition, 'USDT')}
                      </p>
                    </div>
                  </div>
                </>
              )
            ) : (
              <div className="py-8">
                <p className="font-display font-semibold text-lg text-white">
                  Aucun compte {selectedBrokerLabel} connecté
                </p>
                <p className="mt-1.5 text-sm text-[#8FA2BE] max-w-md leading-relaxed">
                  Ouvre la page Broker pour configurer la connexion simulée sur{' '}
                  {selectedBrokerLabel} et afficher les soldes en {isDeriv ? 'USD' : 'USDT'}.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Locked Scanner Status Card */}
        <section className="lg:col-span-5 xl:col-span-4 rounded-2xl bg-[#0C1322] border border-[#2A3C59] p-5 sm:p-6 flex flex-col items-center justify-between text-center">
          <div className="w-full flex items-center justify-between text-xs text-[#8FA2BE]">
            <span>Moteur de scan</span>
            <span className="font-mono font-semibold text-[#8FA2BE]">OFF</span>
          </div>

          <div className="my-5 w-24 h-24 rounded-full bg-[#111B2E] border-2 border-[#2A3C59] flex flex-col items-center justify-center gap-1 text-[#64748B]">
            <Lock className="w-7 h-7" />
            <span className="font-display font-bold text-xs tracking-wider">BLOQUÉ</span>
          </div>

          <div className="space-y-1">
            <p className="text-sm font-semibold text-white">Scanner verrouillé</p>
            <p className="text-xs text-[#8FA2BE] leading-relaxed">
              En attente des règles de stratégie.
            </p>
          </div>
        </section>
      </div>

      {/* Quick Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => setActivePage('scanner')}
          className="flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-[#00E676] hover:bg-[#19f08a] text-[#060A13] font-display font-bold text-base transition-colors cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <ScanLine className="w-5 h-5" strokeWidth={2.4} />
          Ouvrir le graphique &amp; les news
        </button>

        <button
          type="button"
          onClick={() => setActivePage('broker')}
          className="flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-[#0C1322] hover:bg-[#111B2E] border border-[#1E2B42] hover:border-[#38BDF8]/50 text-white font-display font-semibold text-base transition-colors cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
        >
          <Building2 className="w-5 h-5 text-[#38BDF8]" />
          Choisir mon broker
        </button>
      </div>

      {/* Last Signal (strictly empty/locked) + Economic News Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6">
          <SignalCard
            compact
            onActionClick={() => setActivePage('scanner')}
            actionLabel="Voir le graphique en direct"
          />
        </div>

        <section className="lg:col-span-6 rounded-2xl bg-[#0C1322] border border-[#1E2B42] p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#8FA2BE]">News fortes du jour (EUR / USD)</p>
            <p className="font-mono font-bold text-3xl text-white tabular-nums mt-2">
              {highImpactNewsToday.length}
            </p>
            <p className="text-sm text-[#8FA2BE] mt-2 leading-relaxed">
              {highImpactNewsToday.length > 0
                ? `${highImpactNewsToday.length} événement${
                    highImpactNewsToday.length > 1 ? 's' : ''
                  } à impact fort détecté${
                    highImpactNewsToday.length > 1 ? 's' : ''
                  } aujourd’hui.`
                : 'Ouvre la page Scanner pour charger et consulter les annonces EUR et USD d’impact fort du jour.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActivePage('scanner')}
            className="mt-5 w-full py-2.5 px-4 rounded-xl bg-[#111B2E] hover:bg-[#192742] border border-[#1E2B42] text-sm font-medium text-white transition-colors cursor-pointer"
          >
            Consulter le calendrier
          </button>
        </section>
      </div>
    </div>
  );
}
