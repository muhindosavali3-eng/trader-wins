import {
  AlertTriangle,
  Calendar,
  Clock,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAppState } from '../context/AppContext';
import { TIMEZONE } from '../data/tradingData';
import { NewsEvent } from '../types/trading';
import {
  formatClockHMS,
  formatCountdown,
  formatFullDateFrench,
  formatTimeHM,
  getLubumbashiDateKey,
} from '../utils/formatters';

interface RawFeedEvent {
  title?: string;
  country?: string;
  date?: string;
  impact?: string;
  forecast?: string;
  previous?: string;
}

const AUTO_REFRESH_MS = 5 * 60 * 1000;

export function EconomicCalendar() {
  const { highImpactNewsToday, setHighImpactNewsToday } = useAppState();
  const [now, setNow] = useState<Date>(() => new Date());
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  // Live clock ticking every second (Africa/Lubumbashi)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const fetchNews = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading((prev) => (highImpactNewsToday.length === 0 ? true : prev));
      }
      setError(null);

      try {
        const url = isManualRefresh ? '/api/news?refresh=1' : '/api/news';
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as { events?: RawFeedEvent[]; fetchedAt?: string };
        if (!Array.isArray(data.events)) {
          throw new Error('Réponse invalide');
        }

        const todayKey = getLubumbashiDateKey(new Date());

        const filtered: NewsEvent[] = data.events
          .filter((item): item is Required<Pick<RawFeedEvent, 'title' | 'country' | 'date' | 'impact'>> & RawFeedEvent => {
            if (!item || !item.title || !item.date || !item.country || !item.impact) {
              return false;
            }
            const country = item.country.trim().toUpperCase();
            const impact = item.impact.trim();
            if ((country !== 'EUR' && country !== 'USD') || impact !== 'High') {
              return false;
            }
            const parsedDate = new Date(item.date);
            if (Number.isNaN(parsedDate.getTime())) {
              return false;
            }
            return getLubumbashiDateKey(parsedDate) === todayKey;
          })
          .map((item, idx) => {
            const parsedDate = new Date(item.date);
            const forecast = item.forecast?.trim();
            const previous = item.previous?.trim();
            return {
              id: `${item.country}-${parsedDate.getTime()}-${idx}`,
              title: item.title.trim(),
              country: item.country.trim().toUpperCase() as 'EUR' | 'USD',
              date: item.date,
              timestampMs: parsedDate.getTime(),
              impact: 'High' as const,
              forecast: forecast ? forecast : undefined,
              previous: previous ? previous : undefined,
            };
          })
          .sort((a, b) => a.timestampMs - b.timestampMs);

        setHighImpactNewsToday(filtered);
        setLastRefreshed(data.fetchedAt ? new Date(data.fetchedAt) : new Date());
        setError(null);
      } catch {
        setError(
          'Impossible de charger les news économiques réelles pour le moment. Aucune donnée simulée n’est affichée.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setHighImpactNewsToday]
  );

  // Initial load + auto-refresh every 5 minutes
  useEffect(() => {
    void fetchNews(false);
    const interval = window.setInterval(() => {
      void fetchNews(false);
    }, AUTO_REFRESH_MS);
    return () => window.clearInterval(interval);
  }, [fetchNews]);

  const nowMs = now.getTime();
  const fullDateLabel = formatFullDateFrench(now);
  const liveClockLabel = formatClockHMS(now);

  // Next upcoming high-impact event
  const nextUpcoming = highImpactNewsToday.find((ev) => ev.timestampMs > nowMs) ?? null;

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="rounded-2xl bg-[#0C1322] border border-[#1E2B42] p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display font-bold text-xl sm:text-2xl text-white flex items-center gap-2.5">
              <Calendar className="w-5 h-5 text-[#FF4D6A]" />
              News économiques · Impact fort
            </h2>
            <p className="text-sm text-[#8FA2BE]">
              Uniquement EUR et USD · Aujourd’hui ({TIMEZONE})
            </p>
            <p className="text-sm font-medium text-white pt-1">{fullDateLabel}</p>
          </div>

          <div className="flex flex-wrap sm:flex-col items-center sm:items-end justify-between gap-2.5">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#111B2E] border border-[#1E2B42]">
              <Clock className="w-4 h-4 text-[#38BDF8]" />
              <span className="font-mono font-bold text-base text-white tabular-nums">
                {liveClockLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void fetchNews(true)}
              disabled={refreshing || loading}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#111B2E] hover:bg-[#192742] border border-[#1E2B42] text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Actualiser
            </button>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-[#1E2B42] flex flex-wrap items-center justify-between gap-2 text-xs text-[#8FA2BE]">
          <span>
            Dernière actualisation :{' '}
            <span className="font-mono text-white tabular-nums">
              {lastRefreshed ? formatClockHMS(lastRefreshed) : '—'}
            </span>
          </span>
          <span>Actualisation automatique toutes les 5 min</span>
        </div>
      </div>

      {/* Highlighted Next High-Impact Countdown */}
      {!loading && !error && nextUpcoming && (
        <div className="rounded-2xl bg-[#1A1018] border border-[#FF4D6A]/55 p-4 sm:p-5 shadow-[0_0_26px_rgba(255,77,106,0.12)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF4D6A]">
                  <Timer className="w-3.5 h-3.5" />
                  Prochaine news forte
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#38BDF8]/15 border border-[#38BDF8]/35 text-[#38BDF8] font-mono text-xs font-bold">
                  {nextUpcoming.country}
                </span>
                <span className="font-mono text-xs text-[#8FA2BE] tabular-nums">
                  {formatTimeHM(new Date(nextUpcoming.timestampMs))}
                </span>
              </div>
              <p className="font-display font-bold text-base sm:text-lg text-white leading-snug">
                {nextUpcoming.title}
              </p>
            </div>

            <div className="sm:text-right shrink-0">
              <p className="text-xs text-[#FF8A9D]">Compte à rebours</p>
              <p className="font-mono font-bold text-2xl sm:text-3xl text-[#FF4D6A] tabular-nums tracking-tight mt-0.5">
                {formatCountdown(nextUpcoming.timestampMs, nowMs)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Body States */}
      {loading ? (
        <div className="rounded-2xl bg-[#0C1322] border border-[#1E2B42] p-10 flex flex-col items-center justify-center text-center">
          <Loader2 className="w-8 h-8 text-[#38BDF8] animate-spin" />
          <p className="mt-3 text-sm font-medium text-white">
            Chargement des news EUR et USD d’impact fort...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-[#0C1322] border border-[#FF4D6A]/40 p-8 flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#FF4D6A]/15 border border-[#FF4D6A]/35 flex items-center justify-center text-[#FF4D6A]">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <p className="mt-4 font-display font-semibold text-base text-white">
            Erreur de chargement du calendrier
          </p>
          <p className="mt-1.5 text-sm text-[#8FA2BE] max-w-md">{error}</p>
          <button
            type="button"
            onClick={() => void fetchNews(true)}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#38BDF8] text-[#060A13] font-semibold text-sm hover:bg-[#5ccbfa] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Réessayer
          </button>
        </div>
      ) : highImpactNewsToday.length === 0 ? (
        <div className="rounded-2xl bg-[#0C1322] border border-[#1E2B42] p-8 text-center">
          <p className="font-display font-semibold text-base sm:text-lg text-white">
            Aucune news forte EUR ou USD aujourd’hui
          </p>
          <p className="mt-1.5 text-sm text-[#8FA2BE]">{fullDateLabel}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {highImpactNewsToday.map((ev) => {
            const isPast = ev.timestampMs <= nowMs;
            const isNext = nextUpcoming?.id === ev.id;
            return (
              <article
                key={ev.id}
                className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
                  isNext
                    ? 'bg-[#121626] border-[#FF4D6A]/60'
                    : isPast
                    ? 'bg-[#090F1B] border-[#1E2B42] opacity-80'
                    : 'bg-[#0C1322] border-[#1E2B42]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-sm text-white tabular-nums">
                        {formatTimeHM(new Date(ev.timestampMs))}
                      </span>

                      <span className="px-2 py-0.5 rounded-md bg-[#38BDF8]/15 border border-[#38BDF8]/35 text-[#38BDF8] font-mono text-xs font-bold">
                        {ev.country}
                      </span>

                      <span className="px-2 py-0.5 rounded-md bg-[#FF4D6A]/15 border border-[#FF4D6A]/45 text-[#FF4D6A] text-xs font-bold">
                        Impact fort
                      </span>

                      <span
                        className={`text-xs font-semibold ${
                          isPast ? 'text-[#8FA2BE]' : 'text-[#00E676]'
                        }`}
                      >
                        {isPast ? 'Passée' : 'À venir'}
                      </span>
                    </div>

                    <h3 className="font-display font-semibold text-base text-white leading-snug">
                      {ev.title}
                    </h3>
                  </div>

                  {(ev.forecast || ev.previous) && (
                    <div className="flex items-center gap-5 pt-2 sm:pt-0 sm:pl-4 border-t sm:border-t-0 sm:border-l border-[#1E2B42] shrink-0">
                      {ev.forecast && (
                        <div>
                          <p className="text-[11px] text-[#8FA2BE]">Prévision</p>
                          <p className="font-mono font-semibold text-sm text-white tabular-nums mt-0.5">
                            {ev.forecast}
                          </p>
                        </div>
                      )}
                      {ev.previous && (
                        <div>
                          <p className="text-[11px] text-[#8FA2BE]">Précédent</p>
                          <p className="font-mono font-semibold text-sm text-[#8FA2BE] tabular-nums mt-0.5">
                            {ev.previous}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Prudence Note */}
      <div className="p-4 rounded-xl bg-[#0C1322] border border-[#F59E0B]/35 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
        <p className="text-sm text-[#F8FAFC]/90 leading-relaxed">
          Vérifie les événements à impact fort avant de trader. Un signal technique peut être
          invalidé par une annonce économique.
        </p>
      </div>
    </section>
  );
}
