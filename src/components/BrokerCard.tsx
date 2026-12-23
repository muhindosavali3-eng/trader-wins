import { Check } from 'lucide-react';
import { BrokerId, BrokerInfo } from '../types/trading';

interface BrokerCardProps {
  broker: BrokerInfo;
  selected: boolean;
  onSelect: (brokerId: BrokerId) => void;
}

export function BrokerCard({ broker, selected, onSelect }: BrokerCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(broker.id)}
      aria-pressed={selected}
      className={`relative flex flex-col sm:flex-row items-center sm:items-center justify-center sm:justify-start gap-3 sm:gap-4 p-5 sm:p-6 min-h-[140px] sm:min-h-[120px] rounded-2xl border transition-all duration-150 cursor-pointer text-center sm:text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E676] ${
        selected
          ? 'bg-[#0E1E1D] border-[#00E676] shadow-[0_0_26px_rgba(0,230,118,0.22)]'
          : 'bg-[#0C1322] border-[#1E2B42] hover:border-[#2A3C59] hover:bg-[#111B2E]'
      }`}
    >
      {selected && (
        <span
          className="absolute top-3 right-3 w-6 h-6 rounded-full bg-[#00E676] text-[#060A13] flex items-center justify-center shadow-[0_0_12px_rgba(0,230,118,0.65)]"
          aria-label="Broker sélectionné"
        >
          <Check className="w-4 h-4" strokeWidth={3} />
        </span>
      )}

      <div
        className={`w-14 h-14 rounded-2xl border flex items-center justify-center font-display font-bold text-lg tracking-wide shrink-0 ${broker.badgeColor} ${broker.badgeTextColor}`}
      >
        {broker.initials}
      </div>

      <div className="min-w-0 sm:pr-7">
        <span className="font-display font-bold text-lg sm:text-xl text-white leading-tight block">
          {broker.name}
        </span>
        <span className="text-xs sm:text-sm text-[#8FA2BE] mt-1 block">
          {broker.platformLabel} · {broker.currency}
        </span>
        <span className="text-xs text-[#64748B] mt-0.5 hidden sm:block">
          {broker.description}
        </span>
      </div>
    </button>
  );
}
