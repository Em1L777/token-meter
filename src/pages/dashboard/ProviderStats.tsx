import React from 'react';
import { ProviderBreakdownItem } from '../../types/usage';
import { ProviderType } from '../../types/widget';
import { formatCurrencyEur } from '../../utils/format-currency';
import { formatNumber } from '../../utils/format-number';

interface ProviderStatsProps {
  providers: Record<ProviderType, ProviderBreakdownItem>;
}

export const ProviderStats: React.FC<ProviderStatsProps> = ({ providers }) => {
  const items: ProviderBreakdownItem[] = [providers.ChatGPT, providers.Gemini];

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
      <h2 className="text-sm font-semibold text-zinc-100">
        Provider Breakdown
      </h2>
      <p className="mt-0.5 text-xs text-zinc-400">
        Сравнение использования по платформам
      </p>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {items.map((item) => {
          const isChatGpt = item.provider === 'ChatGPT';
          return (
            <div
              key={item.provider}
              className="rounded-xl border border-zinc-800/90 bg-zinc-950/60 p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      isChatGpt ? 'bg-emerald-400' : 'bg-sky-400'
                    }`}
                  />
                  <span className="font-semibold text-zinc-100">
                    {item.provider}
                  </span>
                </div>
                <span className="font-mono text-base font-bold text-emerald-400">
                  {formatCurrencyEur(item.estimatedCostEur)}
                </span>
              </div>

              <dl className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-zinc-400">Диалогов:</dt>
                  <dd className="font-mono text-zinc-200">
                    {formatNumber(item.conversationsCount)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-400">Сообщений:</dt>
                  <dd className="font-mono text-zinc-200">
                    {formatNumber(item.messagesCount)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-400">Input Tokens:</dt>
                  <dd className="font-mono text-zinc-200">
                    {formatNumber(item.inputTokens)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-400">Output Tokens:</dt>
                  <dd className="font-mono text-zinc-200">
                    {formatNumber(item.outputTokens)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-zinc-800/80 pt-2 font-medium">
                  <dt className="text-zinc-300">Total Tokens:</dt>
                  <dd className="font-mono text-zinc-100">
                    {formatNumber(item.totalTokens)}
                  </dd>
                </div>
              </dl>
            </div>
          );
        })}
      </div>
    </section>
  );
};