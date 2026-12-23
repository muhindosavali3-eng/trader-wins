import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  FlaskConical,
  Loader2,
  PlugZap,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useAppState } from '../context/AppContext';
import { AiAnalyzeApiResponse, CandidatePayload } from '../types/ai';
import { formatClockHMS } from '../utils/formatters';

function buildExampleTestCandidate(): CandidatePayload {
  return {
    isTest: true,
    symbol: 'EURUSD',
    broker: 'deriv',
    setup: 'A',
    direction: 'BUY',
    state: 'TEST_CANDIDATE',
    biasD1: 'Haussier',
    biasH4: 'Haussier',
    score: 84,
    scoreBreakdown: {
      bias: 20,
      liquidity: 18,
      displacement: 17,
      entryZone: 12,
      premiumDiscountOte: 8,
      killzone: 9,
      smt: 0,
    },
    blockingFilters: [
      { name: 'Données fraîches', passed: true, detail: 'Dernière bougie M5 reçue à l’instant' },
      { name: 'Calendrier news', passed: true, detail: 'Calendrier à jour (< 12h), aucun blocage actif' },
      { name: 'Killzone active', passed: true, detail: 'New York matin (07:00–10:00 NY)' },
      { name: 'Biais non contraire', passed: true, detail: 'D1 Haussier / H4 Haussier' },
      { name: 'Spread <= 10 % du stop', passed: true, detail: 'Spread 0,00008 vs stop 0,00120 (6,7 %)' },
      { name: 'Objectif final >= 2R', passed: true, detail: 'TP2 à 2,5R' },
      { name: 'Limites du jour', passed: true, detail: '0/3 trades exécutés, drawdown 0 %' },
    ],
    sweptLiquidity: 'EQL M15 et bas séance asiatique (1,04510) balayés puis réintégrés en 2 bougies',
    mss: 'Clôture M5 au-dessus de 1,04605 avec displacement (1,45 × ATR, corps 68 %)',
    entryZone: 'FVG M5 haussier entre 1,04555 et 1,04585 (0,31 × ATR)',
    entryPrice: 1.0457,
    stopLoss: 1.0445,
    targets: [1.0475, 1.0487],
    spread: 0.00008,
    killzone: 'New York matin (08:25 NY)',
    newsStatus: 'CLEAR',
    nextNews: 'Aucune news EUR/USD bloquante dans les 90 prochaines minutes',
    dataTimestamp: new Date().toISOString(),
  };
}

export function AiBrainCard() {
  const { aiStatus, updateAiStatus } = useAppState();
  const [testingConnection, setTestingConnection] = useState(false);
  const [testingAnalysis, setTestingAnalysis] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AiAnalyzeApiResponse | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const handleTestConnection = async () => {
    setTestingConnection(true);
    try {
      const res = await fetch('/api/ai/test', { method: 'POST' });
      const data = (await res.json()) as {
        ok?: boolean;
        model?: string;
        strategyVersion?: string;
        latencyMs?: number;
        errorCode?: string;
        message?: string;
      };
      const nowLabel = formatClockHMS(new Date());

      if (res.ok && data.ok) {
        updateAiStatus({
          configured: true,
          connectionState: 'connected',
          model: data.model || aiStatus.model,
          strategyVersion: data.strategyVersion || aiStatus.strategyVersion,
          lastTestAt: nowLabel,
          lastLatencyMs: typeof data.latencyMs === 'number' ? data.latencyMs : null,
          lastTestMessage: data.message || 'Connexion Groq confirmée.',
        });
      } else {
        const isMissing = data.errorCode === 'SECRET_ABSENT';
        updateAiStatus({
          configured: isMissing ? false : aiStatus.configured,
          connectionState: isMissing ? 'missing' : 'error',
          model: data.model || aiStatus.model,
          lastTestAt: nowLabel,
          lastLatencyMs: typeof data.latencyMs === 'number' ? data.latencyMs : null,
          lastTestMessage: data.message || 'Échec du test de connexion Groq.',
        });
      }
    } catch {
      updateAiStatus({
        connectionState: 'error',
        lastTestAt: formatClockHMS(new Date()),
        lastLatencyMs: null,
        lastTestMessage: 'Impossible de joindre le serveur local (/api/ai/test).',
      });
    } finally {
      setTestingConnection(false);
    }
  };

  const handleTestAnalysis = async () => {
    setTestingAnalysis(true);
    setAnalysisError(null);
    setAnalysisResult(null);

    try {
      const payload = buildExampleTestCandidate();
      const res = await fetch('/api/ai/analyze-candidate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as AiAnalyzeApiResponse;
      if (!res.ok || !data.ok) {
        setAnalysisError(
          data.message || 'L’analyse IA de test n’a pas pu aboutir (IA indisponible).'
        );
        if (data.errorCode === 'SECRET_ABSENT') {
          updateAiStatus({ configured: false, connectionState: 'missing' });
        }
        return;
      }

      setAnalysisResult(data);
      updateAiStatus({
        configured: true,
        connectionState: 'connected',
        lastTestAt: formatClockHMS(new Date()),
        lastLatencyMs:
          typeof data.latencyMs === 'number' && data.latencyMs > 0
            ? data.latencyMs
            : aiStatus.lastLatencyMs,
      });
    } catch {
      setAnalysisError('Erreur réseau lors du test d’analyse IA.');
    } finally {
      setTestingAnalysis(false);
    }
  };

  const statusBadge =
    aiStatus.connectionState === 'connected'
      ? {
          label: 'Connecté',
          textClass: 'text-[#00E676]',
          dotClass: 'bg-[#00E676] shadow-[0_0_8px_rgba(0,230,118,0.85)]',
        }
      : aiStatus.connectionState === 'missing'
      ? {
          label: 'Secret absent',
          textClass: 'text-[#F59E0B]',
          dotClass: 'bg-[#F59E0B]',
        }
      : aiStatus.connectionState === 'configured'
      ? {
          label: 'Configuré',
          textClass: 'text-[#38BDF8]',
          dotClass: 'bg-[#38BDF8]',
        }
      : aiStatus.connectionState === 'loading'
      ? {
          label: 'Vérification...',
          textClass: 'text-[#8FA2BE]',
          dotClass: 'bg-[#8FA2BE] animate-pulse',
        }
      : {
          label: 'Erreur',
          textClass: 'text-[#FF4D6A]',
          dotClass: 'bg-[#FF4D6A]',
        };

  const decisionStyle = (decision?: string) => {
    if (decision === 'VALIDATE') {
      return {
        text: 'text-[#00E676]',
        bg: 'bg-[#00E676]/12 border-[#00E676]/45',
        Icon: CheckCircle2,
      };
    }
    if (decision === 'REJECT' || decision === 'REJECTED_BY_RULES') {
      return {
        text: 'text-[#FF4D6A]',
        bg: 'bg-[#FF4D6A]/12 border-[#FF4D6A]/45',
        Icon: XCircle,
      };
    }
    return {
      text: 'text-[#F59E0B]',
      bg: 'bg-[#F59E0B]/12 border-[#F59E0B]/45',
      Icon: AlertTriangle,
    };
  };

  return (
    <section className="rounded-2xl bg-[#0C1322] border border-[#38BDF8]/35 p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#1E2B42]">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/35 flex items-center justify-center text-[#38BDF8] shrink-0">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-white">
              Cerveau IA
            </h2>
            <p className="text-xs sm:text-sm text-[#8FA2BE] mt-0.5">
              Le moteur calcule, l’IA observe ta stratégie et valide ou rejette.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusBadge.dotClass}`} aria-hidden="true" />
          <span className={`text-xs font-semibold ${statusBadge.textClass}`}>
            {statusBadge.label}
          </span>
        </div>
      </div>

      {/* Key Metadata Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-3 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
          <p className="text-[11px] text-[#8FA2BE]">Fournisseur</p>
          <p className="font-display font-semibold text-sm text-white mt-0.5">
            {aiStatus.provider}
          </p>
        </div>

        <div className="p-3 rounded-xl bg-[#111B2E] border border-[#1E2B42] col-span-2 sm:col-span-1 lg:col-span-1">
          <p className="text-[11px] text-[#8FA2BE]">Modèle</p>
          <p className="font-mono font-semibold text-xs text-[#38BDF8] mt-1 truncate" title={aiStatus.model}>
            {aiStatus.model}
          </p>
        </div>

        <div className="p-3 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
          <p className="text-[11px] text-[#8FA2BE]">Stratégie</p>
          <p className="font-mono font-semibold text-xs text-[#00E676] mt-1">
            {aiStatus.strategyVersion} chargée
          </p>
        </div>

        <div className="p-3 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
          <p className="text-[11px] text-[#8FA2BE]">Dernier test</p>
          <p className="font-mono font-semibold text-sm text-white tabular-nums mt-0.5">
            {aiStatus.lastTestAt ?? '—'}
          </p>
        </div>

        <div className="p-3 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
          <p className="text-[11px] text-[#8FA2BE]">Latence</p>
          <p className="font-mono font-semibold text-sm text-white tabular-nums mt-0.5">
            {aiStatus.lastLatencyMs !== null ? `${aiStatus.lastLatencyMs}\u00a0ms` : '—'}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => void handleTestConnection()}
          disabled={testingConnection || testingAnalysis}
          className="py-3 px-4 rounded-xl bg-[#38BDF8] hover:bg-[#5ccbfa] disabled:opacity-60 text-[#060A13] font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          {testingConnection ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Test de connexion...
            </>
          ) : (
            <>
              <PlugZap className="w-4 h-4" />
              Tester la connexion Groq
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => void handleTestAnalysis()}
          disabled={testingAnalysis || testingConnection}
          className="py-3 px-4 rounded-xl bg-[#111B2E] hover:bg-[#192742] border border-[#38BDF8]/45 disabled:opacity-60 text-white font-display font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          {testingAnalysis ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#38BDF8]" />
              Analyse TEST en cours...
            </>
          ) : (
            <>
              <FlaskConical className="w-4 h-4 text-[#38BDF8]" />
              Tester l’analyse IA
            </>
          )}
        </button>
      </div>

      {/* Last Connection Test Result */}
      {aiStatus.lastTestMessage && (
        <div
          className={`p-3.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2.5 ${
            aiStatus.connectionState === 'connected'
              ? 'bg-[#00E676]/10 border-[#00E676]/35 text-[#BBF7D0]'
              : aiStatus.connectionState === 'missing'
              ? 'bg-[#F59E0B]/10 border-[#F59E0B]/35 text-[#FDE68A]'
              : 'bg-[#FF4D6A]/10 border-[#FF4D6A]/35 text-[#FECDD3]'
          }`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{aiStatus.lastTestMessage}</p>
        </div>
      )}

      {/* Analysis Test Error */}
      {analysisError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-[#FF4D6A]/12 border border-[#FF4D6A]/40 text-sm text-[#FECDD3] flex items-start gap-2.5"
        >
          <AlertTriangle className="w-5 h-5 text-[#FF4D6A] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#FF4D6A]">Échec du test d’analyse IA</p>
            <p className="mt-0.5 text-xs sm:text-sm">{analysisError}</p>
          </div>
        </div>
      )}

      {/* Analysis Test Result (Clearly labeled TEST only) */}
      {analysisResult && analysisResult.analysis && (
        <div className="rounded-xl bg-[#080E1A] border border-[#2A3C59] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2B42]">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="px-2.5 py-1 rounded-md bg-[#F59E0B]/20 border border-[#F59E0B]/50 text-[#F59E0B] font-mono text-xs font-bold">
                TEST UNIQUEMENT
              </span>
              <span className="text-xs text-[#8FA2BE]">
                Candidat exemple · EURUSD · Setup A · Score 84/100
              </span>
              {analysisResult.cached && (
                <span className="text-xs text-[#38BDF8]">· En cache</span>
              )}
            </div>

            {(() => {
              const style = decisionStyle(analysisResult.analysis.decision);
              const Icon = style.Icon;
              return (
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-display font-bold text-sm ${style.bg} ${style.text}`}
                >
                  <Icon className="w-4 h-4" />
                  {analysisResult.analysis.decision}
                  <span className="font-mono text-xs ml-1 tabular-nums">
                    ({analysisResult.analysis.aiConfidence}&nbsp;%)
                  </span>
                </div>
              );
            })()}
          </div>

          <p className="text-sm text-white leading-relaxed">
            {analysisResult.analysis.explanationFr}
          </p>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#8FA2BE]">
            <span>
              Correspondance stratégie :{' '}
              <strong className={analysisResult.analysis.setupMatch ? 'text-[#00E676]' : 'text-[#FF4D6A]'}>
                {analysisResult.analysis.setupMatch ? 'Oui' : 'Non'}
              </strong>
            </span>
            {typeof analysisResult.latencyMs === 'number' && analysisResult.latencyMs > 0 && (
              <span className="font-mono tabular-nums">
                Latence : {analysisResult.latencyMs}&nbsp;ms
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[#0C1322] border border-[#1E2B42]">
              <p className="font-semibold text-[#00E676] mb-1.5">Raisons</p>
              {analysisResult.analysis.reasons.length > 0 ? (
                <ul className="space-y-1 text-[#CBD5E1] list-disc list-inside">
                  {analysisResult.analysis.reasons.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[#64748B]">Aucune</p>
              )}
            </div>

            <div className="p-3 rounded-lg bg-[#0C1322] border border-[#1E2B42]">
              <p className="font-semibold text-[#FF4D6A] mb-1.5">Contradictions</p>
              {analysisResult.analysis.contradictions.length > 0 ? (
                <ul className="space-y-1 text-[#CBD5E1] list-disc list-inside">
                  {analysisResult.analysis.contradictions.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[#64748B]">Aucune contradiction détectée</p>
              )}
            </div>

            {analysisResult.analysis.missingConfirmations.length > 0 && (
              <div className="p-3 rounded-lg bg-[#0C1322] border border-[#1E2B42]">
                <p className="font-semibold text-[#F59E0B] mb-1.5">Confirmations manquantes</p>
                <ul className="space-y-1 text-[#CBD5E1] list-disc list-inside">
                  {analysisResult.analysis.missingConfirmations.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {analysisResult.analysis.riskWarnings.length > 0 && (
              <div className="p-3 rounded-lg bg-[#0C1322] border border-[#1E2B42]">
                <p className="font-semibold text-[#38BDF8] mb-1.5">Points de vigilance</p>
                <ul className="space-y-1 text-[#CBD5E1] list-disc list-inside">
                  {analysisResult.analysis.riskWarnings.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <p className="text-[11px] text-[#64748B]">
            Résultat de test isolé : ce candidat n’est pas un vrai signal et n’est pas ajouté au journal des signaux.
          </p>
        </div>
      )}
    </section>
  );
}
