import crypto from 'crypto';
import { STRATEGY_SYSTEM_PROMPT, STRATEGY_VERSION } from '../strategyMemory.ts';

export const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
export const GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';
export const GROQ_MODEL = process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile';
let resolvedGroqModel: string = GROQ_MODEL;
const GROQ_TIMEOUT_MS = 18_000;
const RETRY_DELAY_MS = 750;
const CACHE_TTL_MS = 15 * 60 * 1000;
const CACHE_MAX_ENTRIES = 200;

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
  setup: 'A' | 'B' | 'C' | 'D' | string;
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

export type AiDecisionValue = 'VALIDATE' | 'REJECT' | 'WAIT';

export interface AiAnalysisResponse {
  decision: AiDecisionValue;
  aiConfidence: number;
  setupMatch: boolean;
  reasons: string[];
  contradictions: string[];
  missingConfirmations: string[];
  riskWarnings: string[];
  explanationFr: string;
}

interface CacheEntry {
  result: AiAnalysisResponse;
  model: string;
  createdAt: number;
}

const analysisCache = new Map<string, CacheEntry>();

export function getGroqApiKey(): string {
  return process.env.GROQ_API_KEY?.trim() || '';
}

export function isGroqConfigured(): boolean {
  return getGroqApiKey().length > 0;
}

export function getAiStatusPayload() {
  return {
    configured: isGroqConfigured(),
    provider: 'Groq' as const,
    model: resolvedGroqModel,
    strategyVersion: STRATEGY_VERSION,
  };
}

const PREFERRED_FALLBACK_MODELS = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'qwen/qwen3-32b',
  'llama-3.1-70b-versatile',
];

async function resolveFallbackGroqModel(): Promise<string | null> {
  const apiKey = getGroqApiKey();
  if (!apiKey) return null;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    const res = await fetch(GROQ_MODELS_URL, {
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'User-Agent': 'TradeBotPro/1.0',
      },
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    const data = (await res.json()) as { data?: Array<{ id?: string; active?: boolean }> };
    const ids = (data.data ?? [])
      .filter((m) => m && typeof m.id === 'string' && m.active !== false)
      .map((m) => m.id as string)
      .filter(
        (id) =>
          !id.includes('whisper') &&
          !id.includes('tts') &&
          !id.includes('guard') &&
          !id.includes('prompt-guard') &&
          !id.includes('embed') &&
          !id.includes('orpheus') &&
          !id.includes('playai')
      );

    for (const pref of PREFERRED_FALLBACK_MODELS) {
      if (ids.includes(pref)) return pref;
    }
    return ids.find((id) => id.includes('gpt-oss')) || ids.find((id) => id.includes('llama')) || ids[0] || null;
  } catch {
    return null;
  }
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isNonEmptyString(v: unknown, maxLen = 240): v is string {
  return typeof v === 'string' && v.trim().length > 0 && v.length <= maxLen;
}

function isStringArray(v: unknown, maxItems = 12, maxLen = 240): v is string[] {
  return (
    Array.isArray(v) &&
    v.length <= maxItems &&
    v.every((item) => typeof item === 'string' && item.length <= maxLen)
  );
}

export function validateCandidate(
  input: unknown
): { ok: true; candidate: CandidatePayload } | { ok: false; error: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'Corps JSON invalide : un objet candidat est requis.' };
  }

  const obj = input as Record<string, unknown>;

  if (!isNonEmptyString(obj.symbol, 20)) {
    return { ok: false, error: 'Champ "symbol" invalide ou manquant.' };
  }
  if (obj.broker !== 'deriv' && obj.broker !== 'binance') {
    return { ok: false, error: 'Champ "broker" invalide (deriv ou binance requis).' };
  }
  if (!isNonEmptyString(obj.setup, 40)) {
    return { ok: false, error: 'Champ "setup" invalide ou manquant.' };
  }
  if (obj.direction !== 'BUY' && obj.direction !== 'SELL') {
    return { ok: false, error: 'Champ "direction" invalide (BUY ou SELL requis).' };
  }
  if (!isNonEmptyString(obj.state, 60)) {
    return { ok: false, error: 'Champ "state" invalide ou manquant.' };
  }
  if (!isNonEmptyString(obj.biasD1, 40) || !isNonEmptyString(obj.biasH4, 40)) {
    return { ok: false, error: 'Champs "biasD1" et "biasH4" requis.' };
  }
  if (!isFiniteNumber(obj.score) || obj.score < 0 || obj.score > 100) {
    return { ok: false, error: 'Champ "score" invalide (0 à 100).' };
  }

  if (!obj.scoreBreakdown || typeof obj.scoreBreakdown !== 'object') {
    return { ok: false, error: 'Champ "scoreBreakdown" manquant.' };
  }
  const sb = obj.scoreBreakdown as Record<string, unknown>;
  const sbKeys: Array<keyof ScoreBreakdown> = [
    'bias',
    'liquidity',
    'displacement',
    'entryZone',
    'premiumDiscountOte',
    'killzone',
    'smt',
  ];
  for (const key of sbKeys) {
    if (!isFiniteNumber(sb[key]) || sb[key] < 0 || sb[key] > 25) {
      return { ok: false, error: `Détail de score "${key}" invalide.` };
    }
  }

  if (!Array.isArray(obj.blockingFilters) || obj.blockingFilters.length === 0 || obj.blockingFilters.length > 20) {
    return { ok: false, error: 'Champ "blockingFilters" invalide ou vide.' };
  }
  const parsedFilters: BlockingFilter[] = [];
  for (const f of obj.blockingFilters) {
    if (!f || typeof f !== 'object') {
      return { ok: false, error: 'Entrée de filtre bloquant invalide.' };
    }
    const fo = f as Record<string, unknown>;
    if (!isNonEmptyString(fo.name, 100) || typeof fo.passed !== 'boolean') {
      return { ok: false, error: 'Chaque filtre bloquant doit contenir "name" et "passed" (booléen).' };
    }
    parsedFilters.push({
      name: fo.name.trim(),
      passed: fo.passed,
      detail: typeof fo.detail === 'string' ? fo.detail.slice(0, 200) : undefined,
    });
  }

  if (!isNonEmptyString(obj.sweptLiquidity, 200)) {
    return { ok: false, error: 'Champ "sweptLiquidity" manquant.' };
  }
  if (!isNonEmptyString(obj.mss, 200)) {
    return { ok: false, error: 'Champ "mss" manquant.' };
  }
  if (!isNonEmptyString(obj.entryZone, 200)) {
    return { ok: false, error: 'Champ "entryZone" manquant.' };
  }
  if (!isFiniteNumber(obj.entryPrice) || !isFiniteNumber(obj.stopLoss)) {
    return { ok: false, error: 'Champs "entryPrice" et "stopLoss" numériques requis.' };
  }
  if (
    !Array.isArray(obj.targets) ||
    obj.targets.length === 0 ||
    obj.targets.length > 6 ||
    !obj.targets.every((t) => isFiniteNumber(t))
  ) {
    return { ok: false, error: 'Champ "targets" invalide (tableau numérique requis).' };
  }
  if (!isFiniteNumber(obj.spread) || obj.spread < 0) {
    return { ok: false, error: 'Champ "spread" invalide.' };
  }
  if (!isNonEmptyString(obj.killzone, 100)) {
    return { ok: false, error: 'Champ "killzone" manquant.' };
  }
  if (!isNonEmptyString(obj.newsStatus, 100)) {
    return { ok: false, error: 'Champ "newsStatus" manquant.' };
  }
  if (!isNonEmptyString(obj.dataTimestamp, 60)) {
    return { ok: false, error: 'Champ "dataTimestamp" manquant.' };
  }

  const candidate: CandidatePayload = {
    isTest: obj.isTest === true,
    symbol: obj.symbol.trim().toUpperCase(),
    broker: obj.broker,
    setup: obj.setup.trim(),
    direction: obj.direction,
    state: obj.state.trim(),
    biasD1: obj.biasD1.trim(),
    biasH4: obj.biasH4.trim(),
    score: obj.score,
    scoreBreakdown: {
      bias: sb.bias as number,
      liquidity: sb.liquidity as number,
      displacement: sb.displacement as number,
      entryZone: sb.entryZone as number,
      premiumDiscountOte: sb.premiumDiscountOte as number,
      killzone: sb.killzone as number,
      smt: sb.smt as number,
    },
    blockingFilters: parsedFilters,
    sweptLiquidity: obj.sweptLiquidity.trim(),
    mss: obj.mss.trim(),
    entryZone: obj.entryZone.trim(),
    entryPrice: obj.entryPrice,
    stopLoss: obj.stopLoss,
    targets: obj.targets as number[],
    spread: obj.spread,
    killzone: obj.killzone.trim(),
    newsStatus: obj.newsStatus.trim(),
    nextNews: typeof obj.nextNews === 'string' ? obj.nextNews.trim().slice(0, 160) : undefined,
    dataTimestamp: obj.dataTimestamp.trim(),
  };

  return { ok: true, candidate };
}

export function checkRulesGate(candidate: CandidatePayload): {
  passed: boolean;
  reasons: string[];
} {
  const failures: string[] = [];

  for (const filter of candidate.blockingFilters) {
    if (!filter.passed) {
      failures.push(
        filter.detail ? `${filter.name} (${filter.detail})` : filter.name
      );
    }
  }

  if (candidate.score < 65) {
    failures.push(`Score insuffisant (${candidate.score}/100, minimum requis : 65).`);
  }

  return {
    passed: failures.length === 0,
    reasons: failures,
  };
}

function fingerprintCandidate(candidate: CandidatePayload): string {
  const canonical = JSON.stringify({
    strategyVersion: STRATEGY_VERSION,
    model: GROQ_MODEL,
    symbol: candidate.symbol,
    broker: candidate.broker,
    setup: candidate.setup,
    direction: candidate.direction,
    state: candidate.state,
    biasD1: candidate.biasD1,
    biasH4: candidate.biasH4,
    score: candidate.score,
    scoreBreakdown: candidate.scoreBreakdown,
    blockingFilters: candidate.blockingFilters,
    sweptLiquidity: candidate.sweptLiquidity,
    mss: candidate.mss,
    entryZone: candidate.entryZone,
    entryPrice: candidate.entryPrice,
    stopLoss: candidate.stopLoss,
    targets: candidate.targets,
    spread: candidate.spread,
    killzone: candidate.killzone,
    newsStatus: candidate.newsStatus,
    nextNews: candidate.nextNews ?? '',
    dataTimestamp: candidate.dataTimestamp,
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

function pruneCache() {
  const now = Date.now();
  for (const [k, entry] of analysisCache.entries()) {
    if (now - entry.createdAt > CACHE_TTL_MS) {
      analysisCache.delete(k);
    }
  }
  while (analysisCache.size > CACHE_MAX_ENTRIES) {
    const oldestKey = analysisCache.keys().next().value;
    if (oldestKey) analysisCache.delete(oldestKey);
    else break;
  }
}

export function validateAiDecision(raw: unknown): AiAnalysisResponse | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;

  if (o.decision !== 'VALIDATE' && o.decision !== 'REJECT' && o.decision !== 'WAIT') {
    return null;
  }
  if (!isFiniteNumber(o.aiConfidence) || o.aiConfidence < 0 || o.aiConfidence > 100) {
    return null;
  }
  if (typeof o.setupMatch !== 'boolean') {
    return null;
  }
  if (!isStringArray(o.reasons, 12, 260)) return null;
  if (!isStringArray(o.contradictions, 12, 260)) return null;
  if (!isStringArray(o.missingConfirmations, 12, 260)) return null;
  if (!isStringArray(o.riskWarnings, 12, 260)) return null;
  if (!isNonEmptyString(o.explanationFr, 800)) return null;

  return {
    decision: o.decision,
    aiConfidence: Math.round(o.aiConfidence),
    setupMatch: o.setupMatch,
    reasons: o.reasons.map((s) => s.trim()).filter(Boolean),
    contradictions: o.contradictions.map((s) => s.trim()).filter(Boolean),
    missingConfirmations: o.missingConfirmations.map((s) => s.trim()).filter(Boolean),
    riskWarnings: o.riskWarnings.map((s) => s.trim()).filter(Boolean),
    explanationFr: o.explanationFr.trim(),
  };
}

function logGroqCall(info: {
  route: string;
  model: string;
  status: string | number;
  latencyMs: number;
  tokens?: number;
  errCode?: string;
}) {
  const tokenPart = typeof info.tokens === 'number' ? ` tokens=${info.tokens}` : '';
  const errPart = info.errCode ? ` errCode=${info.errCode}` : '';
  console.log(
    `[Groq] route=${info.route} model=${info.model} status=${info.status} latency=${info.latencyMs}ms${tokenPart}${errPart}`
  );
}

async function callGroqChat(
  messages: Array<{ role: 'system' | 'user'; content: string }>,
  options: { maxTokens: number; jsonMode: boolean; route: string },
  allowModelFallback = true
): Promise<
  | { ok: true; content: string; model: string; latencyMs: number; totalTokens?: number }
  | {
      ok: false;
      statusCode: number;
      errorCode: 'SECRET_ABSENT' | 'CLE_REFUSEE' | 'RETRYABLE' | 'FAILED';
      providerMessage?: string;
      latencyMs: number;
    }
> {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    return { ok: false, statusCode: 0, errorCode: 'SECRET_ABSENT', latencyMs: 0 };
  }

  const activeModel = resolvedGroqModel;
  const startedAt = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GROQ_TIMEOUT_MS);

  try {
    const body: Record<string, unknown> = {
      model: activeModel,
      messages,
      temperature: 0.1,
      max_tokens: options.maxTokens,
    };
    if (options.jsonMode) {
      body.response_format = { type: 'json_object' };
    }

    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'User-Agent': 'TradeBotPro/1.0',
      },
      body: JSON.stringify(body),
    });

    clearTimeout(timeout);
    const latencyMs = Date.now() - startedAt;

    if (response.status === 401 || response.status === 403) {
      logGroqCall({ route: options.route, model: activeModel, status: response.status, latencyMs });
      return { ok: false, statusCode: response.status, errorCode: 'CLE_REFUSEE', latencyMs };
    }

    if (response.status === 429 || response.status >= 500) {
      logGroqCall({ route: options.route, model: activeModel, status: response.status, latencyMs });
      return { ok: false, statusCode: response.status, errorCode: 'RETRYABLE', latencyMs };
    }

    if (!response.ok) {
      let errCode = '';
      let safeReason = '';
      try {
        const errJson = (await response.json()) as {
          error?: { code?: string; type?: string; message?: string };
        };
        errCode = String(errJson.error?.code || errJson.error?.type || '');
        if (errJson.error?.message) {
          safeReason = errJson.error.message.replace(/gsk_[A-Za-z0-9_-]+/g, '[redacted]').slice(0, 140);
        }
      } catch {
        // Ignore parse error
      }
      logGroqCall({ route: options.route, model: activeModel, status: response.status, latencyMs, errCode });

      // If configured default model is retired/unavailable, resolve an active model from Groq once
      if (
        allowModelFallback &&
        (response.status === 404 || errCode === 'model_not_found' || errCode === 'model_decommissioned')
      ) {
        const fallback = await resolveFallbackGroqModel();
        if (fallback && fallback !== activeModel) {
          resolvedGroqModel = fallback;
          return callGroqChat(messages, options, false);
        }
      }

      return {
        ok: false,
        statusCode: response.status,
        errorCode: 'FAILED',
        providerMessage: safeReason || `HTTP ${response.status}`,
        latencyMs,
      };
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { total_tokens?: number };
    };
    const content = data.choices?.[0]?.message?.content;
    const totalTokens = data.usage?.total_tokens;

    logGroqCall({
      route: options.route,
      model: activeModel,
      status: response.status,
      latencyMs,
      tokens: totalTokens,
    });

    if (typeof content !== 'string' || !content.trim()) {
      return { ok: false, statusCode: response.status, errorCode: 'RETRYABLE', latencyMs };
    }

    return { ok: true, content: content.trim(), model: activeModel, latencyMs, totalTokens };
  } catch {
    clearTimeout(timeout);
    const latencyMs = Date.now() - startedAt;
    logGroqCall({ route: options.route, model: activeModel, status: 'NETWORK_ERROR', latencyMs });
    return { ok: false, statusCode: 0, errorCode: 'RETRYABLE', latencyMs };
  }
}

export async function runGroqConnectionTest() {
  if (!isGroqConfigured()) {
    return {
      ok: false as const,
      errorCode: 'SECRET_ABSENT' as const,
      model: resolvedGroqModel,
      strategyVersion: STRATEGY_VERSION,
      message: 'Secret GROQ_API_KEY absent côté serveur. Configure-le dans Settings → Secrets.',
    };
  }

  const res = await callGroqChat(
    [
      {
        role: 'system',
        content: `Tu es le module IA de TradeBot Pro. Stratégie active : ${STRATEGY_VERSION}. Réponds très brièvement en français.`,
      },
      {
        role: 'user',
        content: 'Confirme en une courte phrase que la connexion Groq fonctionne.',
      },
    ],
    { maxTokens: 120, jsonMode: false, route: '/api/ai/test' }
  );

  if (!res.ok) {
    if (res.errorCode === 'CLE_REFUSEE') {
      return {
        ok: false as const,
        errorCode: 'CLE_REFUSEE' as const,
        model: resolvedGroqModel,
        strategyVersion: STRATEGY_VERSION,
        latencyMs: res.latencyMs,
        message: 'Clé API refusée par Groq (401/403). Vérifie le secret GROQ_API_KEY.',
      };
    }
    return {
      ok: false as const,
      errorCode: 'AI_UNAVAILABLE' as const,
      model: resolvedGroqModel,
      strategyVersion: STRATEGY_VERSION,
      latencyMs: res.latencyMs,
      message: res.providerMessage
        ? `Groq indisponible : ${res.providerMessage}`
        : 'Connexion à Groq momentanément indisponible. Réessaie dans quelques instants.',
    };
  }

  return {
    ok: true as const,
    model: res.model,
    strategyVersion: STRATEGY_VERSION,
    latencyMs: res.latencyMs,
    message: res.content.slice(0, 180),
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function analyzeCandidateWithGroq(candidate: CandidatePayload) {
  // 1. Strict server-side rule gate: AI can never bypass failing rules or score < 65
  const gate = checkRulesGate(candidate);
  if (!gate.passed) {
    return {
      ok: true as const,
      decision: 'REJECTED_BY_RULES' as const,
      strategyVersion: STRATEGY_VERSION,
      model: resolvedGroqModel,
      cached: false,
      calledGroq: false,
      reasons: gate.reasons,
      explanationFr: `Candidat rejeté automatiquement par le moteur de règles avant appel IA : ${gate.reasons.join(' · ')}`,
    };
  }

  // 2. Secret check
  if (!isGroqConfigured()) {
    return {
      ok: false as const,
      errorCode: 'SECRET_ABSENT' as const,
      strategyVersion: STRATEGY_VERSION,
      model: resolvedGroqModel,
      message: 'Secret GROQ_API_KEY absent côté serveur.',
    };
  }

  // 3. Cache check by candidate fingerprint
  pruneCache();
  const fp = fingerprintCandidate(candidate);
  const existing = analysisCache.get(fp);
  if (existing && Date.now() - existing.createdAt < CACHE_TTL_MS) {
    return {
      ok: true as const,
      decision: existing.result.decision,
      analysis: existing.result,
      strategyVersion: STRATEGY_VERSION,
      model: existing.model,
      cached: true,
      calledGroq: false,
      latencyMs: 0,
    };
  }

  // 4. Build strict prompt (never mutate candidate prices/scores)
  const userMessage = `Analyse uniquement ce candidat JSON selon la stratégie ${STRATEGY_VERSION}. Ne modifie ni n'invente aucun prix, niveau ou score. Retourne strictement le JSON demandé.\n\n${JSON.stringify(candidate)}`;

  const messages: Array<{ role: 'system' | 'user'; content: string }> = [
    { role: 'system', content: STRATEGY_SYSTEM_PROMPT },
    { role: 'user', content: userMessage },
  ];

  // Try up to 2 attempts (initial + 1 retry on 429/5xx/network/invalid JSON)
  let totalLatency = 0;
  let useJsonMode = true;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const call = await callGroqChat(messages, {
      maxTokens: 1600,
      jsonMode: useJsonMode,
      route: '/api/ai/analyze-candidate',
    });
    totalLatency += call.latencyMs;

    if (!call.ok) {
      if (call.errorCode === 'CLE_REFUSEE') {
        return {
          ok: false as const,
          errorCode: 'CLE_REFUSEE' as const,
          strategyVersion: STRATEGY_VERSION,
          model: resolvedGroqModel,
          latencyMs: totalLatency,
          message: 'Clé refusée par Groq.',
        };
      }
      if (attempt === 1) {
        if (call.errorCode === 'FAILED' && useJsonMode) {
          useJsonMode = false;
        }
        await delay(RETRY_DELAY_MS);
        continue;
      }
      return {
        ok: false as const,
        errorCode: 'AI_UNAVAILABLE' as const,
        strategyVersion: STRATEGY_VERSION,
        model: resolvedGroqModel,
        latencyMs: totalLatency,
        message: call.providerMessage
          ? `IA Groq indisponible : ${call.providerMessage}`
          : 'IA Groq indisponible après nouvelle tentative. Ce candidat ne peut pas devenir une alerte A+.',
      };
    }

    let cleanedContent = call.content.trim();
    const fenceMatch = cleanedContent.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    if (fenceMatch) {
      cleanedContent = fenceMatch[1].trim();
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(cleanedContent);
    } catch {
      if (attempt === 1) {
        await delay(RETRY_DELAY_MS);
        continue;
      }
      return {
        ok: false as const,
        errorCode: 'AI_UNAVAILABLE' as const,
        strategyVersion: STRATEGY_VERSION,
        model: resolvedGroqModel,
        latencyMs: totalLatency,
        message: 'Réponse JSON invalide reçue depuis Groq. Ce candidat ne peut pas devenir une alerte A+.',
      };
    }

    const validated = validateAiDecision(parsedJson);
    if (!validated) {
      if (attempt === 1) {
        await delay(RETRY_DELAY_MS);
        continue;
      }
      return {
        ok: false as const,
        errorCode: 'AI_UNAVAILABLE' as const,
        strategyVersion: STRATEGY_VERSION,
        model: resolvedGroqModel,
        latencyMs: totalLatency,
        message: 'Schéma de réponse IA invalide. Ce candidat ne peut pas devenir une alerte A+.',
      };
    }

    analysisCache.set(fp, {
      result: validated,
      model: call.model,
      createdAt: Date.now(),
    });

    return {
      ok: true as const,
      decision: validated.decision,
      analysis: validated,
      strategyVersion: STRATEGY_VERSION,
      model: call.model,
      cached: false,
      calledGroq: true,
      latencyMs: totalLatency,
    };
  }

  return {
    ok: false as const,
    errorCode: 'AI_UNAVAILABLE' as const,
    strategyVersion: STRATEGY_VERSION,
    model: resolvedGroqModel,
    latencyMs: totalLatency,
    message: 'IA Groq indisponible.',
  };
}
