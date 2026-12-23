import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import {
  BROKERS,
  DEMO_BINANCE_METRICS,
  DEMO_DERIV_METRICS,
  getSymbolsForBroker,
} from '../data/tradingData';
import { AiStatusState } from '../types/ai';
import {
  AppPage,
  BinanceAccountMetrics,
  BinanceEnvironment,
  BinanceMarketType,
  BrokerId,
  DerivAccountMetrics,
  DerivAccountType,
  NewsEvent,
  SymbolCode,
  TimeframeCode,
} from '../types/trading';

interface PersistedState {
  selectedBrokerId: BrokerId;
  selectedSymbol: SymbolCode;
  selectedTimeframe: TimeframeCode;
  isConnected: boolean;
  derivServer: string;
  derivAccountNumber: string;
  derivAccountType: DerivAccountType;
  binanceMarketType: BinanceMarketType;
  binanceEnvironment: BinanceEnvironment;
  binanceApiKeyLabel: string;
}

const STORAGE_KEY = 'tradebot_pro_state_v2';

const DEFAULT_PERSISTED: PersistedState = {
  selectedBrokerId: 'deriv',
  selectedSymbol: 'XAUUSD',
  selectedTimeframe: 'M15',
  isConnected: false,
  derivServer: 'Deriv-Demo',
  derivAccountNumber: '',
  derivAccountType: 'demo',
  binanceMarketType: 'spot',
  binanceEnvironment: 'testnet',
  binanceApiKeyLabel: '',
};

const DEFAULT_AI_STATUS: AiStatusState = {
  configured: false,
  provider: 'Groq',
  model: 'llama-3.3-70b-versatile',
  strategyVersion: 'ICT_SMC_V1',
  connectionState: 'loading',
  lastTestAt: null,
  lastLatencyMs: null,
  lastTestMessage: null,
};

function isValidBroker(id: unknown): id is BrokerId {
  return id === 'deriv' || id === 'binance';
}

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const brokerId: BrokerId = isValidBroker(parsed.selectedBrokerId)
      ? parsed.selectedBrokerId
      : 'deriv';
    const brokerSymbols = getSymbolsForBroker(brokerId);
    const validSymbol = brokerSymbols.some((s) => s.code === parsed.selectedSymbol)
      ? (parsed.selectedSymbol as SymbolCode)
      : brokerSymbols[0].code;

    return {
      ...DEFAULT_PERSISTED,
      ...parsed,
      selectedBrokerId: brokerId,
      selectedSymbol: validSymbol,
    };
  } catch {
    return DEFAULT_PERSISTED;
  }
}

interface AppContextValue {
  activePage: AppPage;
  setActivePage: (page: AppPage) => void;
  selectedBrokerId: BrokerId;
  selectedBrokerLabel: string;
  selectBroker: (brokerId: BrokerId) => void;
  selectedSymbol: SymbolCode;
  setSelectedSymbol: (symbol: SymbolCode) => void;
  selectedTimeframe: TimeframeCode;
  setSelectedTimeframe: (timeframe: TimeframeCode) => void;
  isConnected: boolean;
  disconnectAccount: () => void;
  derivServer: string;
  setDerivServer: (server: string) => void;
  derivAccountNumber: string;
  derivAccountType: DerivAccountType;
  setDerivAccountType: (type: DerivAccountType) => void;
  connectDeriv: (accountNumber: string, server: string, type: DerivAccountType) => void;
  derivMetrics: DerivAccountMetrics;
  binanceMarketType: BinanceMarketType;
  setBinanceMarketType: (market: BinanceMarketType) => void;
  binanceEnvironment: BinanceEnvironment;
  setBinanceEnvironment: (env: BinanceEnvironment) => void;
  binanceApiKeyLabel: string;
  connectBinance: (apiKey: string, market: BinanceMarketType, env: BinanceEnvironment) => void;
  binanceMetrics: BinanceAccountMetrics;
  highImpactNewsToday: NewsEvent[];
  setHighImpactNewsToday: (events: NewsEvent[]) => void;
  aiStatus: AiStatusState;
  updateAiStatus: (patch: Partial<AiStatusState>) => void;
  refreshAiStatus: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function maskApiKey(key: string): string {
  const cleaned = key.trim();
  if (cleaned.length <= 8) return '••••••••';
  return `${cleaned.slice(0, 4)}••••${cleaned.slice(-4)}`;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [activePage, setActivePage] = useState<AppPage>('accueil');
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [highImpactNewsToday, setHighImpactNewsToday] = useState<NewsEvent[]>([]);
  const [aiStatus, setAiStatus] = useState<AiStatusState>(DEFAULT_AI_STATUS);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const refreshAiStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/ai/status', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        configured: boolean;
        provider: string;
        model: string;
        strategyVersion: string;
      };
      setAiStatus((prev) => ({
        ...prev,
        configured: Boolean(data.configured),
        provider: data.provider || 'Groq',
        model: data.model || prev.model,
        strategyVersion: data.strategyVersion || 'ICT_SMC_V1',
        connectionState: !data.configured
          ? 'missing'
          : prev.connectionState === 'connected'
          ? 'connected'
          : prev.connectionState === 'error'
          ? 'error'
          : 'configured',
      }));
    } catch {
      setAiStatus((prev) => ({
        ...prev,
        connectionState: 'error',
      }));
    }
  }, []);

  useEffect(() => {
    void refreshAiStatus();
  }, [refreshAiStatus]);

  const updateAiStatus = useCallback((patch: Partial<AiStatusState>) => {
    setAiStatus((prev) => ({ ...prev, ...patch }));
  }, []);

  const brokerInfo = BROKERS.find((b) => b.id === state.selectedBrokerId) ?? BROKERS[0];

  const selectBroker = (brokerId: BrokerId) => {
    setState((prev) => {
      if (prev.selectedBrokerId === brokerId) return prev;
      const firstSymbol = getSymbolsForBroker(brokerId)[0].code;
      return {
        ...prev,
        selectedBrokerId: brokerId,
        selectedSymbol: firstSymbol,
        isConnected: false,
      };
    });
  };

  const setSelectedSymbol = (symbol: SymbolCode) => {
    setState((prev) => ({ ...prev, selectedSymbol: symbol }));
  };

  const setSelectedTimeframe = (timeframe: TimeframeCode) => {
    setState((prev) => ({ ...prev, selectedTimeframe: timeframe }));
  };

  const setDerivServer = (server: string) => {
    setState((prev) => ({ ...prev, derivServer: server }));
  };

  const setDerivAccountType = (type: DerivAccountType) => {
    setState((prev) => ({
      ...prev,
      derivAccountType: type,
      derivServer: type === 'demo' ? 'Deriv-Demo' : 'Deriv-Server',
    }));
  };

  const connectDeriv = (accountNumber: string, server: string, type: DerivAccountType) => {
    setState((prev) => ({
      ...prev,
      selectedBrokerId: 'deriv',
      isConnected: true,
      derivAccountNumber: accountNumber.trim(),
      derivServer: server,
      derivAccountType: type,
    }));
  };

  const setBinanceMarketType = (market: BinanceMarketType) => {
    setState((prev) => ({ ...prev, binanceMarketType: market }));
  };

  const setBinanceEnvironment = (env: BinanceEnvironment) => {
    setState((prev) => ({ ...prev, binanceEnvironment: env }));
  };

  const connectBinance = (apiKey: string, market: BinanceMarketType, env: BinanceEnvironment) => {
    setState((prev) => ({
      ...prev,
      selectedBrokerId: 'binance',
      isConnected: true,
      binanceMarketType: market,
      binanceEnvironment: env,
      binanceApiKeyLabel: maskApiKey(apiKey),
    }));
  };

  const disconnectAccount = () => {
    setState((prev) => ({ ...prev, isConnected: false }));
  };

  return (
    <AppContext.Provider
      value={{
        activePage,
        setActivePage,
        selectedBrokerId: state.selectedBrokerId,
        selectedBrokerLabel: brokerInfo.name,
        selectBroker,
        selectedSymbol: state.selectedSymbol,
        setSelectedSymbol,
        selectedTimeframe: state.selectedTimeframe,
        setSelectedTimeframe,
        isConnected: state.isConnected,
        disconnectAccount,
        derivServer: state.derivServer,
        setDerivServer,
        derivAccountNumber: state.derivAccountNumber,
        derivAccountType: state.derivAccountType,
        setDerivAccountType,
        connectDeriv,
        derivMetrics: DEMO_DERIV_METRICS,
        binanceMarketType: state.binanceMarketType,
        setBinanceMarketType,
        binanceEnvironment: state.binanceEnvironment,
        setBinanceEnvironment,
        binanceApiKeyLabel: state.binanceApiKeyLabel,
        connectBinance,
        binanceMetrics: DEMO_BINANCE_METRICS,
        highImpactNewsToday,
        setHighImpactNewsToday,
        aiStatus,
        updateAiStatus,
        refreshAiStatus,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppState(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppState doit être utilisé à l’intérieur de AppProvider');
  }
  return ctx;
}
