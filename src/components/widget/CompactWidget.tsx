import React from 'react';
import { formatCurrencyEur } from '../../utils/format-currency';

interface CompactWidgetProps {
  totalCostEur: number;
  hasWarning: boolean;
  onExpand: () => void;
}

export const CompactWidget: React.FC<CompactWidgetProps> = ({
  totalCostEur,
  hasWarning,
  onExpand,
}) => {
  return (
    <button
      type="button"
      onClick={onExpand}
      title="Развернуть TokenMeter"
      className="group flex items-center gap-2.5 rounded-full border border-zinc-700/80 bg-zinc-900/95 px-3.5 py-2 text-zinc-100 shadow-lg shadow-black/40 backdrop-blur-md transition-all duration-150 hover:border-emerald-500/60 hover:bg-zinc-800/95 active:scale-95 cursor-pointer select-none"
    >
      <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-3.5 w-3.5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z"
          />
        </svg>
        {hasWarning && (
          <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-amber-400" />
        )}
      </span>

      <span className="font-mono text-xs font-semibold tracking-tight text-emerald-400">
        {formatCurrencyEur(totalCostEur)}
      </span>
    </button>
  );
};