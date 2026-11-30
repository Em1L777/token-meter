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
      className="group flex items-center gap-2 rounded-full border border-zinc-200/90 bg-white/95 px-3.5 py-2 text-zinc-900 shadow-lg shadow-zinc-900/10 backdrop-blur-md transition-all duration-150 hover:border-sky-500/50 hover:bg-zinc-50 active:scale-95 cursor-pointer select-none dark:border-zinc-700/80 dark:bg-zinc-900/95 dark:text-zinc-100 dark:shadow-black/40 dark:hover:border-sky-400/50 dark:hover:bg-zinc-800/95"
    >
      <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-sky-500/20 to-emerald-500/20 text-sky-600 dark:text-sky-400">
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
            d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"
          />
        </svg>
        {hasWarning && (
          <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white dark:ring-zinc-900" />
        )}
      </span>

      <span className="font-mono text-xs font-semibold tabular-nums tracking-tight text-zinc-900 dark:text-zinc-100">
        {formatCurrencyEur(totalCostEur)}
      </span>
    </button>
  );
};
