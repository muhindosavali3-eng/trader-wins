import { Building2, Home, ScanLine } from 'lucide-react';
import { useAppState } from '../context/AppContext';
import { AppPage } from '../types/trading';

interface NavItem {
  id: AppPage;
  label: string;
  subtitle: string;
  icon: typeof Home;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'accueil', label: 'Accueil', subtitle: 'Tableau de bord', icon: Home },
  { id: 'broker', label: 'Broker', subtitle: 'Deriv & Binance', icon: Building2 },
  { id: 'scanner', label: 'Scanner', subtitle: 'Graphique & news', icon: ScanLine },
];

export function Navigation() {
  const {
    activePage,
    setActivePage,
    selectedBrokerId,
    selectedBrokerLabel,
    isConnected,
    derivAccountType,
    binanceEnvironment,
  } = useAppState();

  const modeLabel =
    selectedBrokerId === 'deriv'
      ? derivAccountType === 'demo'
        ? 'Démo'
        : 'Réel'
      : binanceEnvironment === 'testnet'
      ? 'Testnet'
      : 'Réel';

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 bg-[#080E1A] border-r border-[#1E2B42] z-40">
        <div className="px-6 pt-7 pb-6 border-b border-[#1E2B42]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#00E676]/15 border border-[#00E676]/40 flex items-center justify-center shrink-0">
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
            <div className="min-w-0">
              <p className="font-display font-bold text-lg tracking-tight text-white truncate">
                TradeBot Pro
              </p>
              <p className="text-xs text-[#8FA2BE] truncate">Deriv &amp; Binance</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1.5" aria-label="Navigation principale">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePage(item.id)}
                className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E676] ${
                  active
                    ? 'bg-[#00E676]/12 text-[#00E676] border border-[#00E676]/35 shadow-[0_0_20px_rgba(0,230,118,0.08)]'
                    : 'text-[#8FA2BE] hover:text-white hover:bg-[#111B2E] border border-transparent'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" strokeWidth={active ? 2.25 : 1.8} />
                <div className="min-w-0">
                  <div className="text-sm font-semibold leading-tight whitespace-nowrap">
                    {item.label}
                  </div>
                  <div
                    className={`text-xs leading-tight mt-0.5 truncate ${
                      active ? 'text-[#00E676]/80' : 'text-[#64748B]'
                    }`}
                  >
                    {item.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#1E2B42]">
          <button
            type="button"
            onClick={() => setActivePage('broker')}
            className="w-full p-3.5 rounded-xl bg-[#0C1322] border border-[#1E2B42] hover:border-[#2A3C59] text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#8FA2BE]">Broker sélectionné</span>
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  isConnected
                    ? 'bg-[#00E676] shadow-[0_0_8px_rgba(0,230,118,0.8)]'
                    : 'bg-[#FF4D6A] shadow-[0_0_8px_rgba(255,77,106,0.7)]'
                }`}
                aria-hidden="true"
              />
            </div>
            <p className="text-sm font-semibold text-white mt-1 truncate">{selectedBrokerLabel}</p>
            <p className="text-xs text-[#8FA2BE] mt-0.5">
              {isConnected ? `Connecté · ${modeLabel}` : 'Déconnecté'}
            </p>
          </button>
        </div>
      </aside>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-[#080E1A]/95 backdrop-blur-md border-t border-[#1E2B42] pb-safe"
        aria-label="Navigation mobile"
      >
        <div className="grid grid-cols-3 h-16 max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePage(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00E676] ${
                  active ? 'text-[#00E676]' : 'text-[#8FA2BE] hover:text-white'
                }`}
              >
                {active && (
                  <span
                    className="absolute top-0 inset-x-6 h-0.5 rounded-b-full bg-[#00E676] shadow-[0_0_10px_#00E676]"
                    aria-hidden="true"
                  />
                )}
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.8} />
                <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
