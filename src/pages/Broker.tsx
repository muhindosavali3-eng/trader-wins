import { FormEvent, useState } from 'react';
import {
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Server,
  ShieldAlert,
  ShieldCheck,
  Unplug,
} from 'lucide-react';
import { BrokerCard } from '../components/BrokerCard';
import { useAppState } from '../context/AppContext';
import { BROKERS } from '../data/tradingData';
import { BinanceEnvironment, BinanceMarketType, DerivAccountType } from '../types/trading';
import { formatCurrency } from '../utils/formatters';

export function Broker() {
  const {
    selectedBrokerId,
    selectedBrokerLabel,
    selectBroker,
    isConnected,
    disconnectAccount,
    // Deriv
    derivServer,
    setDerivServer,
    derivAccountNumber,
    derivAccountType,
    setDerivAccountType,
    connectDeriv,
    derivMetrics,
    // Binance
    binanceMarketType,
    setBinanceMarketType,
    binanceEnvironment,
    setBinanceEnvironment,
    binanceApiKeyLabel,
    connectBinance,
    binanceMetrics,
  } = useAppState();

  // Ephemeral local inputs — passwords & Secret Keys are NEVER persisted or logged
  const [accountNumberInput, setAccountNumberInput] = useState(derivAccountNumber || '');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [secretKeyInput, setSecretKeyInput] = useState('');
  const [showSecretKey, setShowSecretKey] = useState(false);

  const [isConnecting, setIsConnecting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isDeriv = selectedBrokerId === 'deriv';
  const derivServers = BROKERS.find((b) => b.id === 'deriv')?.servers ?? [
    'Deriv-Demo',
    'Deriv-Server',
    'Deriv-Server-02',
  ];

  const handleBrokerSelect = (brokerId: 'deriv' | 'binance') => {
    selectBroker(brokerId);
    setFormError(null);
    setPasswordInput('');
    setSecretKeyInput('');
    setShowPassword(false);
    setShowSecretKey(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (isConnected) {
      disconnectAccount();
      return;
    }

    if (isDeriv) {
      const cleanedAccount = accountNumberInput.trim();
      if (!cleanedAccount) {
        setFormError('Veuillez entrer un numéro de compte MT5 Deriv.');
        return;
      }
      if (!passwordInput) {
        setFormError('Veuillez saisir un mot de passe pour la simulation locale.');
        return;
      }

      setIsConnecting(true);
      window.setTimeout(() => {
        connectDeriv(cleanedAccount, derivServer, derivAccountType);
        setPasswordInput(''); // Immediately clear from memory
        setShowPassword(false);
        setIsConnecting(false);
      }, 900);
    } else {
      const cleanedKey = apiKeyInput.trim();
      if (!cleanedKey) {
        setFormError('Veuillez saisir votre API Key Binance.');
        return;
      }
      if (!secretKeyInput) {
        setFormError('Veuillez saisir votre Secret Key pour la simulation locale.');
        return;
      }

      setIsConnecting(true);
      window.setTimeout(() => {
        connectBinance(cleanedKey, binanceMarketType, binanceEnvironment);
        setApiKeyInput(''); // Immediately clear raw key from memory
        setSecretKeyInput(''); // Immediately clear secret from memory
        setShowSecretKey(false);
        setIsConnecting(false);
      }, 900);
    }
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-10">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-[#1E2B42]">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
            Broker
          </h1>
          <p className="text-sm text-[#8FA2BE] mt-1">
            Choisis ton broker : Deriv ou Binance
          </p>
        </div>

        <div className="inline-flex items-center gap-2 text-sm">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              isConnected
                ? 'bg-[#00E676] shadow-[0_0_8px_rgba(0,230,118,0.8)]'
                : 'bg-[#FF4D6A]'
            }`}
            aria-hidden="true"
          />
          <span className={isConnected ? 'text-[#00E676] font-semibold' : 'text-[#8FA2BE]'}>
            {isConnected ? `Connecté à ${selectedBrokerLabel}` : 'Non connecté'}
          </span>
        </div>
      </header>

      {/* Only 2 Large Side-by-Side Broker Cards */}
      <section aria-label="Sélection du broker" className="grid grid-cols-2 gap-3.5 sm:gap-5">
        {BROKERS.map((broker) => (
          <BrokerCard
            key={broker.id}
            broker={broker}
            selected={selectedBrokerId === broker.id}
            onSelect={handleBrokerSelect}
          />
        ))}
      </section>

      {/* Connection Form + Account Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Dynamic Form */}
        <section className="lg:col-span-6 rounded-2xl bg-[#0C1322] border border-[#1E2B42] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#1E2B42]">
            <div>
              <h2 className="font-display font-bold text-lg text-white">
                {isDeriv ? 'Connexion Deriv MT5' : 'Connexion Binance API'}
              </h2>
              <p className="text-xs text-[#8FA2BE] mt-0.5">
                {isDeriv ? 'Plateforme : MT5 (simulation locale)' : 'Spot & Futures (simulation locale)'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#38BDF8]">
              {isDeriv ? <Server className="w-3.5 h-3.5" /> : <KeyRound className="w-3.5 h-3.5" />}
              {isDeriv ? 'MT5' : 'API'}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {isDeriv ? (
              <>
                {/* Deriv Account Type */}
                <div>
                  <p className="text-xs font-semibold text-[#8FA2BE] mb-2">Type de compte</p>
                  <div className="grid grid-cols-2 gap-2.5 p-1 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
                    {(['demo', 'real'] as DerivAccountType[]).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setDerivAccountType(type);
                          setFormError(null);
                        }}
                        className={`py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                          derivAccountType === type
                            ? type === 'demo'
                              ? 'bg-[#00E676] text-[#060A13]'
                              : 'bg-[#38BDF8] text-[#060A13]'
                            : 'text-[#8FA2BE] hover:text-white'
                        }`}
                      >
                        {type === 'demo' ? 'Démo' : 'Réel'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Deriv Server Dropdown */}
                <div>
                  <label
                    htmlFor="deriv-server"
                    className="block text-xs font-semibold text-[#8FA2BE] mb-2"
                  >
                    Serveur
                  </label>
                  <select
                    id="deriv-server"
                    value={derivServer}
                    onChange={(e) => setDerivServer(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#111B2E] border border-[#1E2B42] focus:border-[#38BDF8] text-white text-sm focus:outline-none font-mono"
                  >
                    {derivServers.map((srv) => (
                      <option key={srv} value={srv} className="bg-[#0C1322] text-white">
                        {srv}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Deriv Account Number */}
                <div>
                  <label
                    htmlFor="deriv-account"
                    className="block text-xs font-semibold text-[#8FA2BE] mb-2"
                  >
                    Numéro de compte
                  </label>
                  <input
                    id="deriv-account"
                    type="text"
                    inputMode="numeric"
                    value={accountNumberInput}
                    onChange={(e) => setAccountNumberInput(e.target.value)}
                    placeholder="Ex. 40182945"
                    className="w-full px-4 py-3 rounded-xl bg-[#111B2E] border border-[#1E2B42] focus:border-[#38BDF8] text-white placeholder-[#64748B] text-sm font-mono tabular-nums focus:outline-none"
                  />
                </div>

                {/* Deriv Password */}
                <div>
                  <label
                    htmlFor="deriv-password"
                    className="block text-xs font-semibold text-[#8FA2BE] mb-2"
                  >
                    Mot de passe
                  </label>
                  <div className="relative">
                    <input
                      id="deriv-password"
                      type={showPassword ? 'text' : 'password'}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      autoComplete="off"
                      placeholder={isConnected ? '••••••••' : 'Saisir un mot de passe'}
                      className="w-full pl-4 pr-12 py-3 rounded-xl bg-[#111B2E] border border-[#1E2B42] focus:border-[#38BDF8] text-white placeholder-[#64748B] text-sm focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#8FA2BE] hover:text-white hover:bg-[#1E2B42]/60 transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Binance Warning */}
                <div className="p-3.5 rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/40 flex items-start gap-2.5">
                  <ShieldAlert className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm text-[#FDE68A] leading-relaxed">
                    Utilise une clé avec permissions de lecture et de trading seulement, jamais de
                    permission de retrait
                  </p>
                </div>

                {/* Spot / Futures */}
                <div>
                  <p className="text-xs font-semibold text-[#8FA2BE] mb-2">Marché</p>
                  <div className="grid grid-cols-2 gap-2.5 p-1 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
                    {(['spot', 'futures'] as BinanceMarketType[]).map((market) => (
                      <button
                        key={market}
                        type="button"
                        onClick={() => {
                          setBinanceMarketType(market);
                          setFormError(null);
                        }}
                        className={`py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                          binanceMarketType === market
                            ? 'bg-[#38BDF8] text-[#060A13]'
                            : 'text-[#8FA2BE] hover:text-white'
                        }`}
                      >
                        {market === 'spot' ? 'Spot' : 'Futures'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Testnet / Réel */}
                <div>
                  <p className="text-xs font-semibold text-[#8FA2BE] mb-2">Environnement</p>
                  <div className="grid grid-cols-2 gap-2.5 p-1 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
                    {(['testnet', 'real'] as BinanceEnvironment[]).map((env) => (
                      <button
                        key={env}
                        type="button"
                        onClick={() => {
                          setBinanceEnvironment(env);
                          setFormError(null);
                        }}
                        className={`py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                          binanceEnvironment === env
                            ? env === 'testnet'
                              ? 'bg-[#00E676] text-[#060A13]'
                              : 'bg-[#F59E0B] text-[#060A13]'
                            : 'text-[#8FA2BE] hover:text-white'
                        }`}
                      >
                        {env === 'testnet' ? 'Testnet' : 'Réel'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* API Key */}
                <div>
                  <label
                    htmlFor="binance-api-key"
                    className="block text-xs font-semibold text-[#8FA2BE] mb-2"
                  >
                    API Key
                  </label>
                  <input
                    id="binance-api-key"
                    type="text"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    autoComplete="off"
                    placeholder={isConnected ? binanceApiKeyLabel : 'Colle ton API Key'}
                    className="w-full px-4 py-3 rounded-xl bg-[#111B2E] border border-[#1E2B42] focus:border-[#38BDF8] text-white placeholder-[#64748B] text-sm font-mono focus:outline-none"
                  />
                </div>

                {/* Secret Key */}
                <div>
                  <label
                    htmlFor="binance-secret-key"
                    className="block text-xs font-semibold text-[#8FA2BE] mb-2"
                  >
                    Secret Key
                  </label>
                  <div className="relative">
                    <input
                      id="binance-secret-key"
                      type={showSecretKey ? 'text' : 'password'}
                      value={secretKeyInput}
                      onChange={(e) => setSecretKeyInput(e.target.value)}
                      autoComplete="off"
                      placeholder={isConnected ? '••••••••' : 'Saisir la Secret Key'}
                      className="w-full pl-4 pr-12 py-3 rounded-xl bg-[#111B2E] border border-[#1E2B42] focus:border-[#38BDF8] text-white placeholder-[#64748B] text-sm font-mono focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecretKey((v) => !v)}
                      aria-label={
                        showSecretKey ? 'Masquer la Secret Key' : 'Afficher la Secret Key'
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#8FA2BE] hover:text-white hover:bg-[#1E2B42]/60 transition-colors cursor-pointer"
                    >
                      {showSecretKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </>
            )}

            <p className="text-xs text-[#8FA2BE] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#00E676] shrink-0" />
              Simulation locale : {isDeriv ? 'le mot de passe' : 'la Secret Key'} n’est ni{' '}
              {isDeriv ? 'envoyé ni enregistré' : 'envoyée ni enregistrée'}.
            </p>

            {formError && (
              <p
                role="alert"
                className="p-3 rounded-xl bg-[#FF4D6A]/12 border border-[#FF4D6A]/35 text-sm text-[#FF8A9D]"
              >
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={isConnecting}
              className={`w-full py-3.5 px-5 rounded-xl font-display font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-70 ${
                isConnected
                  ? 'bg-[#FF4D6A]/15 hover:bg-[#FF4D6A]/25 border border-[#FF4D6A]/45 text-[#FF4D6A]'
                  : 'bg-[#00E676] hover:bg-[#19f08a] text-[#060A13]'
              }`}
            >
              {isConnecting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Connexion en cours...
                </>
              ) : isConnected ? (
                <>
                  <Unplug className="w-5 h-5" />
                  Déconnecter
                </>
              ) : (
                'Connecter'
              )}
            </button>
          </form>
        </section>

        {/* Account Summary Panel */}
        <section className="lg:col-span-6 rounded-2xl bg-[#0C1322] border border-[#1E2B42] p-5 sm:p-6 flex flex-col">
          {isConnected ? (
            isDeriv ? (
              <>
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#1E2B42]">
                  <div>
                    <h2 className="font-display font-bold text-lg text-white">
                      Compte Deriv MT5
                    </h2>
                    <p className="text-xs text-[#8FA2BE] mt-0.5 font-mono">
                      {derivServer} · {derivAccountType === 'demo' ? 'Démo' : 'Réel'}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00E676]">
                    <span className="w-2 h-2 rounded-full bg-[#00E676]" aria-hidden="true" />
                    Connecté
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-5">
                  <div className="p-4 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
                    <p className="text-xs text-[#8FA2BE]">Solde</p>
                    <p className="font-mono font-bold text-lg text-white tabular-nums mt-1">
                      {formatCurrency(derivMetrics.balance, 'USD')}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
                    <p className="text-xs text-[#8FA2BE]">Equity</p>
                    <p className="font-mono font-bold text-lg text-white tabular-nums mt-1">
                      {formatCurrency(derivMetrics.equity, 'USD')}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
                    <p className="text-xs text-[#8FA2BE]">Marge libre</p>
                    <p className="font-mono font-bold text-lg text-[#38BDF8] tabular-nums mt-1">
                      {formatCurrency(derivMetrics.freeMargin, 'USD')}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
                    <p className="text-xs text-[#8FA2BE]">Levier</p>
                    <p className="font-mono font-bold text-lg text-white tabular-nums mt-1">
                      {derivMetrics.leverage}
                    </p>
                  </div>
                </div>

                <div className="mt-3 p-4 rounded-xl bg-[#111B2E] border border-[#1E2B42] flex items-center justify-between">
                  <span className="text-xs text-[#8FA2BE]">Numéro de compte</span>
                  <span className="font-mono font-bold text-sm text-white tabular-nums">
                    {derivAccountNumber || '—'}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#1E2B42]">
                  <div>
                    <h2 className="font-display font-bold text-lg text-white">
                      Compte Binance
                    </h2>
                    <p className="text-xs text-[#8FA2BE] mt-0.5 font-mono">
                      {binanceMarketType === 'spot' ? 'Spot' : 'Futures'} ·{' '}
                      {binanceEnvironment === 'testnet' ? 'Testnet' : 'Réel'}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00E676]">
                    <span className="w-2 h-2 rounded-full bg-[#00E676]" aria-hidden="true" />
                    Connecté
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
                  <div className="p-4 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
                    <p className="text-xs text-[#8FA2BE]">Solde total</p>
                    <p className="font-mono font-bold text-lg text-white tabular-nums mt-1">
                      {formatCurrency(binanceMetrics.totalBalance, 'USDT')}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
                    <p className="text-xs text-[#8FA2BE]">Disponible</p>
                    <p className="font-mono font-bold text-lg text-[#00E676] tabular-nums mt-1">
                      {formatCurrency(binanceMetrics.available, 'USDT')}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
                    <p className="text-xs text-[#8FA2BE]">En position</p>
                    <p className="font-mono font-bold text-lg text-[#38BDF8] tabular-nums mt-1">
                      {formatCurrency(binanceMetrics.inPosition, 'USDT')}
                    </p>
                  </div>
                </div>

                <div className="mt-3 p-4 rounded-xl bg-[#111B2E] border border-[#1E2B42] flex items-center justify-between">
                  <span className="text-xs text-[#8FA2BE]">API Key masquée</span>
                  <span className="font-mono font-bold text-sm text-white">
                    {binanceApiKeyLabel || '••••••••'}
                  </span>
                </div>
              </>
            )
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4">
              <div className="w-14 h-14 rounded-2xl bg-[#111B2E] border border-[#1E2B42] flex items-center justify-center text-[#38BDF8]">
                {isDeriv ? <Server className="w-7 h-7" /> : <KeyRound className="w-7 h-7" />}
              </div>
              <h2 className="mt-4 font-display font-bold text-lg text-white">
                {isDeriv
                  ? 'Compte Deriv non connecté'
                  : 'Compte Binance non connecté'}
              </h2>
              <p className="mt-2 text-sm text-[#8FA2BE] max-w-sm leading-relaxed">
                {isDeriv
                  ? 'Renseigne ton serveur MT5, ton numéro de compte et un mot de passe pour simuler la connexion USD.'
                  : 'Saisis ton API Key et ta Secret Key (sans permission de retrait) pour simuler la connexion USDT.'}
              </p>
            </div>
          )}

          <p className="mt-auto pt-5 text-xs text-[#64748B]">
            Les soldes affichés après connexion sont des valeurs de simulation locale.
          </p>
        </section>
      </div>
    </div>
  );
}
