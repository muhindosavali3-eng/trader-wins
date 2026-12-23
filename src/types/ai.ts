export type AiConnectionState = 'loading' | 'connected' | 'missing' | 'configured' | 'error';

export interface AiStatusState {
  configured: boolean;
  provider: string;
  model: string;
  strategyVersion: string;
  connectionState: AiConnectionState;
  lastTestAt: string | null;
  lastLatencyMs: number | null;
  lastTestMessage: string | null;
}

export interface BlockingFilter {
  name: string;
  passed: boolean;
  detail?: string;
}

export interface ScoreBreakdown {
  bias: number;
  liquidity: number;
  displacement: number;
  entryZone: number;
  premiumDiscountOte: number;
  killzone: number;
  smt: number;
}

export interface CandidatePayload {
  isTest?: boolean;
  symbol: string;
  broker: 'deriv' | 'binance';
  setup: string;
  direction: 'BUY' | 'SELL';
  state: string;
  biasD1: string;
  biasH4: string;
  score: number;
  scoreBreakdown: ScoreBreakdown;
  blockingFilters: BlockingFilter[];
  sweptLiquidity: string;
  mss: string;
  entryZone: string;
  entryPrice: number;
  stopLoss: number;
  targets: number[];
  spread: number;
  killzone: string;
  newsStatus: string;
  nextNews?: string;
  dataTimestamp: string;
}

export type AiDecisionValue = 'VALIDATE' | 'REJECT' | 'WAIT' | 'REJECTED_BY_RULES';

export interface AiAnalysisDetail {
  decision: 'VALIDATE' | 'REJECT' | 'WAIT';
  aiConfidence: number;
  setupMatch: boolean;
  reasons: string[];
  contradictions: string[];
  missingConfirmations: string[];
  riskWarnings: string[];
  explanationFr: string;
}

export interface AiAnalyzeApiResponse {
  ok: boolean;
  decision?: AiDecisionValue;
  analysis?: AiAnalysisDetail;
  reasons?: string[];
  explanationFr?: string;
  strategyVersion?: string;
  model?: string;
  cached?: boolean;
  calledGroq?: boolean;
  latencyMs?: number;
  errorCode?: string;
  message?: string;
}
