import React from 'react';
import { DailySpendPoint } from '../../types/usage';
import { formatCurrencyEur } from '../../utils/format-currency';
import { formatNumber } from '../../utils/format-number';

interface UsageChartProps {
  data: DailySpendPoint[];
}

export const UsageChart: React.FC<UsageChartProps> = ({ data }) => {
  const maxCost = Math.max(...data.map((d) => d.totalCostEur), 0);
  const maxTokens = Math.max(...data.map((d) => d.totalTokens), 0);
  const useTokensScale = maxCost === 0 && maxTokens > 0;

  return (
    <section className="rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/70">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Активность за 7 дней
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {useTokensScale
              ? 'Объём токенов по дням (задайте тарифы ниже для расчёта в €)'
              : 'Условные затраты в евро (€) по дням'}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-600 dark:bg-sky-400/10 dark:text-sky-300">
          <span className="h-2 w-2 rounded-full bg-sky-500 dark:bg-sky-400" />
          Gemini
        </span>
      </div>

      <div className="mt-6 grid h-44 grid-cols-7 items-end gap-3 border-b border-zinc-200/80 pt-4 pb-2 dark:border-zinc-800/80">
        {data.map((point) => {
          const totalHeightPct = useTokensScale
            ? (point.totalTokens / maxTokens) * 100
            : maxCost > 0
              ? (point.totalCostEur / maxCost) * 100
              : 0;

          const hasActivity = point.totalTokens > 0 || point.totalCostEur > 0;

          return (
            <div
              key={point.dateKey}
              className="group relative flex h-full flex-col items-center justify-end"
            >
              {/* Всплывающая подсказка при наведении */}
              <div className="pointer-events-none absolute -top-14 z-10 hidden w-32 rounded-xl border border-zinc-200 bg-white p-2 text-[11px] shadow-lg group-hover:block dark:border-zinc-700 dark:bg-zinc-950">
                <div className="font-medium text-zinc-700 dark:text-zinc-200">
                  {point.label}
                </div>
                <div className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatCurrencyEur(point.totalCostEur)}
                </div>
                <div className="font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                  {formatNumber(point.totalTokens)} tok
                </div>
              </div>

              {/* Столбец графика */}
              <div className="flex w-full max-w-[44px] flex-1 items-end justify-center">
                {hasActivity ? (
                  <div
                    style={{ height: `${Math.max(totalHeightPct, 6)}%` }}
                    className="w-full rounded-t-lg bg-gradient-to-t from-sky-500 to-emerald-400 transition-all duration-200 group-hover:brightness-110"
                  />
                ) : (
                  <div className="h-1 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Подписи дат под осью X */}
      <div className="mt-2.5 grid grid-cols-7 gap-3 text-center text-[11px] text-zinc-500 dark:text-zinc-400">
        {data.map((point) => (
          <div key={point.dateKey} className="truncate">
            {point.label}
          </div>
        ))}
      </div>
    </section>
  );
};
