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
  // Если тарифы ещё не заданы (все затраты 0), строим высоту столбцов по количеству токенов
  const useTokensScale = maxCost === 0 && maxTokens > 0;

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            Расходы за последние 7 дней
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            {useTokensScale
              ? 'Масштаб по объёму токенов (задайте тарифы ниже для расчёта в €)'
              : 'Условная стоимость в евро (€) по дням'}
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-zinc-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
            ChatGPT
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />
            Gemini
          </span>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-7 gap-3 items-end h-44 pt-4 border-b border-zinc-800/80 pb-2">
        {data.map((point) => {
          const totalHeightPct = useTokensScale
            ? (point.totalTokens / maxTokens) * 100
            : maxCost > 0
              ? (point.totalCostEur / maxCost) * 100
              : 0;

          const chatGptSharePct =
            point.totalCostEur > 0
              ? (point.chatGptCostEur / point.totalCostEur) * 100
              : 100;

          const geminiSharePct =
            point.totalCostEur > 0
              ? (point.geminiCostEur / point.totalCostEur) * 100
              : 0;

          const hasActivity = point.totalTokens > 0 || point.totalCostEur > 0;

          return (
            <div
              key={point.dateKey}
              className="group relative flex h-full flex-col items-center justify-end"
            >
              {/* Всплывающая подсказка при наведении */}
              <div className="pointer-events-none absolute -top-14 z-10 hidden w-36 rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-[11px] shadow-xl group-hover:block">
                <div className="font-medium text-zinc-200">{point.label}</div>
                <div className="font-mono text-emerald-400">
                  {formatCurrencyEur(point.totalCostEur)}
                </div>
                <div className="text-zinc-400">
                  {formatNumber(point.totalTokens)} tok
                </div>
              </div>

              {/* Столбец графика */}
              <div className="flex w-full max-w-[42px] flex-1 items-end justify-center">
                {hasActivity ? (
                  <div
                    style={{ height: `${Math.max(totalHeightPct, 6)}%` }}
                    className="flex w-full flex-col overflow-hidden rounded-t-md transition-all duration-200 group-hover:brightness-110"
                  >
                    {useTokensScale ? (
                      <div className="h-full w-full bg-emerald-500/70" />
                    ) : (
                      <>
                        {geminiSharePct > 0 && (
                          <div
                            style={{ height: `${geminiSharePct}%` }}
                            className="w-full bg-sky-400"
                          />
                        )}
                        {chatGptSharePct > 0 && (
                          <div
                            style={{ height: `${chatGptSharePct}%` }}
                            className="w-full bg-emerald-400"
                          />
                        )}
                      </>
                    )}
                  </div>
                ) : (
                  <div className="h-1 w-full rounded bg-zinc-800" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Подписи дат под осью X */}
      <div className="mt-2 grid grid-cols-7 gap-3 text-center text-[11px] text-zinc-400">
        {data.map((point) => (
          <div key={point.dateKey} className="truncate">
            {point.label}
          </div>
        ))}
      </div>
    </section>
  );
};