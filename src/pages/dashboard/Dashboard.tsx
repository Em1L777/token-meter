import React from 'react';
import { useUsageStats } from '../../hooks/useUsageStats';
import { formatCurrencyEur } from '../../utils/format-currency';
import { formatNumber } from '../../utils/format-number';
import { PricingSettings } from './PricingSettings';
import { ProviderStats } from './ProviderStats';
import { UsageChart } from './UsageChart';

export const Dashboard: React.FC = () => {
  const {
    isLoading,
    conversations,
    models,
    summary,
    saveModels,
    clearHistory,
  } = useUsageStats();

  const handleClear = async () => {
    const confirmed = window.confirm(
      'Очистить всю локальную историю диалогов TokenMeter? Настройки тарифов сохранятся.'
    );
    if (confirmed) {
      await clearHistory();
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-zinc-400 text-sm">
        Загрузка статистики TokenMeter...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        {/* Шапка страницы */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="h-3 w-3 rounded-full bg-emerald-400" />
              <h1 className="text-xl font-bold tracking-tight text-zinc-100">
                TokenMeter Dashboard
              </h1>
              <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-[11px] text-zinc-400">
                Estimated Usage & Cost
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Локальная аналитика условного расхода токенов в ChatGPT и Google Gemini. Все данные хранятся только в вашем браузере.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClear}
            className="rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs text-zinc-400 transition-colors hover:border-red-500/40 hover:text-red-400 cursor-pointer"
          >
            Сбросить историю
          </button>
        </header>

        {/* Блок 1: Основные карточки Dashboard */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border border-emerald-500/30 bg-zinc-900/80 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Total Estimated Cost
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-emerald-400">
              {formatCurrencyEur(summary.totalEstimatedCostEur)}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Total Input Tokens
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-zinc-100">
              {formatNumber(summary.totalInputTokens)}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Total Output Tokens
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-zinc-100">
              {formatNumber(summary.totalOutputTokens)}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Total Conversations
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-zinc-100">
              {formatNumber(summary.totalConversations)}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Total Messages
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-zinc-100">
              {formatNumber(summary.totalMessages)}
            </div>
          </div>
        </section>

        {/* Блок 2: Usage Statistics (периоды) */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
          <h2 className="text-sm font-semibold text-zinc-100">
            Usage Statistics
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3.5">
              <div className="text-xs text-zinc-400">Estimated Cost Today</div>
              <div className="mt-1 font-mono text-lg font-semibold text-zinc-100">
                {formatCurrencyEur(summary.periods.todayEur)}
              </div>
            </div>
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3.5">
              <div className="text-xs text-zinc-400">
                Estimated Cost This Week
              </div>
              <div className="mt-1 font-mono text-lg font-semibold text-zinc-100">
                {formatCurrencyEur(summary.periods.thisWeekEur)}
              </div>
            </div>
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3.5">
              <div className="text-xs text-zinc-400">
                Estimated Cost This Month
              </div>
              <div className="mt-1 font-mono text-lg font-semibold text-zinc-100">
                {formatCurrencyEur(summary.periods.thisMonthEur)}
              </div>
            </div>
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3.5">
              <div className="text-xs text-zinc-400">Total Cost All Time</div>
              <div className="mt-1 font-mono text-lg font-semibold text-emerald-400">
                {formatCurrencyEur(summary.periods.allTimeEur)}
              </div>
            </div>
          </div>
        </section>

        {/* Блок 3: График за 7 дней + разбивка по провайдерам */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <UsageChart data={summary.last7Days} />
          <ProviderStats providers={summary.providers} />
        </div>

        {/* Блок 4: Настройка тарифов моделей */}
        <PricingSettings models={models} onSaveModels={saveModels} />

        {/* Блок 5: История сохранённых диалогов */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
          <h2 className="text-sm font-semibold text-zinc-100">
            Отслеживаемые диалоги ({conversations.length})
          </h2>

          {conversations.length === 0 ? (
            <p className="mt-3 text-xs text-zinc-400">
              Пока нет сохранённых диалогов. Откройте ChatGPT или Gemini — статистика появится здесь автоматически.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-400">
                    <th className="pb-2.5 pr-4">Диалог</th>
                    <th className="pb-2.5 pr-4">Провайдер</th>
                    <th className="pb-2.5 pr-4">Сообщения</th>
                    <th className="pb-2.5 pr-4">Токены (In / Out)</th>
                    <th className="pb-2.5 text-right">Est. Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {conversations.map((conv) => (
                    <tr key={conv.conversationId}>
                      <td className="py-3 pr-4 font-medium text-zinc-200 max-w-xs truncate">
                        {conv.title}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                            conv.provider === 'ChatGPT'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-sky-500/15 text-sky-300'
                          }`}
                        >
                          {conv.provider}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-mono text-zinc-300">
                        {conv.userMessages} / {conv.aiResponses}
                      </td>
                      <td className="py-3 pr-4 font-mono text-zinc-300">
                        {formatNumber(conv.inputTokens)} /{' '}
                        {formatNumber(conv.outputTokens)}
                      </td>
                      <td className="py-3 text-right font-mono font-semibold text-emerald-400">
                        {formatCurrencyEur(conv.totalCostEur)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};