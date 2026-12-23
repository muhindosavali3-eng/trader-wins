import { Lock } from 'lucide-react';
import { SCANNER_ENGINE_STATE } from '../engine/scannerEngine';

interface SignalCardProps {
  compact?: boolean;
  onActionClick?: () => void;
  actionLabel?: string;
}

/**
 * Carte d'état verrouillé du scanner.
 * Aucun signal BUY/SELL/ATTENDRE, aucune confiance et aucun plan de trade
 * ne sont affichés tant que la stratégie n'est pas définie.
 */
export function SignalCard({ compact = false, onActionClick, actionLabel }: SignalCardProps) {
  if (compact) {
    return (
      <div className="rounded-2xl bg-[#0C1322] border border-[#1E2B42] p-5 flex flex-col justify-between h-full">
        <div>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-[#8FA2BE]">Dernier signal</p>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8FA2BE]">
              <Lock className="w-3.5 h-3.5" />
              Verrouillé
            </span>
          </div>

          <div className="mt-5 flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#111B2E] border border-[#2A3C59] flex items-center justify-center text-[#8FA2BE] shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <p className="text-sm sm:text-base font-medium text-white leading-relaxed">
              Aucun signal pour le moment, scanner en attente de la stratégie.
            </p>
          </div>
        </div>

        {onActionClick && actionLabel && (
          <button
            type="button"
            onClick={onActionClick}
            className="mt-5 w-full py-2.5 px-4 rounded-xl bg-[#111B2E] hover:bg-[#192742] border border-[#1E2B42] text-sm font-medium text-white transition-colors cursor-pointer"
          >
            {actionLabel}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-[#0C1322] border border-[#2A3C59] p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-[#111B2E] border border-[#2A3C59] flex items-center justify-center text-[#8FA2BE] shrink-0">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="font-display font-bold text-lg sm:text-xl text-white">
            Scanner verrouillé
          </h3>
          <p className="text-sm text-[#8FA2BE] leading-relaxed">
            {SCANNER_ENGINE_STATE.reason}
          </p>
        </div>
      </div>
    </div>
  );
}
