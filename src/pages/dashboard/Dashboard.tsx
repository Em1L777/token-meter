import React, { useEffect, useMemo, useState } from 'react';
import { useUsageStats } from '../../hooks/useUsageStats';
import { computeTotalCostUsd } from '../../utils/export-report';
import { formatCurrencyEur } from '../../utils/format-currency';
import { formatNumber } from '../../utils/format-number';
import { ExportReportDropdown } from './ExportReportDropdown';
import { PricingSettings } from './PricingSettings';
import { UsageChart } from './UsageChart';
import { UsageEquivalentsCard } from './UsageEquivalentsCard';

const THEME_STORAGE_KEY = 'tokenmeter_dashboard_theme';

function formatConversationTitle(title: string): string {
  const trimmed = title.trim();
  if (!trimmed || trimmed === 'Новый диалог Gemini') {
    return 'New Gemini Chat';
  }
  return trimmed;
}

export const Dashboard: React.FC = () => {
  const {
    isLoading,
    conversations,
    models,
    coffeePriceUsd,
    summary,
    saveModels,
    saveCoffeePriceUsd,
    clearHistory,
  } = useUsageStats();

  const totalCostUsd = useMemo(
    () => computeTotalCostUsd(conversations, models),
    [conversations, models]
  );

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = window.localStorage?.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage?.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    }
  }, [isDark]);

  const handleClear = async () => {
    const confirmed = window.confirm(
      'Clear all local TokenMeter conversation history? Your pricing settings will be preserved.'
    );
    if (confirmed) {
      await clearHistory();
    }
  };

  if (isLoading) {
    return (
      <div className={isDark ? 'dark' : ''}>
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 text-sm text-zinc-500 dark:bg-zinc-950 dark:text-zinc-400">
          Loading TokenMeter stats...
        </div>
      </div>
    );
  }

  const latestConversation = conversations[0] ?? null;
  const totalTokens = summary.totalTokens;
  const inputPct =
    totalTokens > 0 ? Math.round((summary.totalInputTokens / totalTokens) * 100) : 50;
  const outputPct = totalTokens > 0 ? 100 - inputPct : 50;

  return (
    <div className={isDark ? 'dark' : ''}>
      <div className="min-h-screen overflow-x-hidden bg-zinc-50 text-zinc-900 transition-colors dark:bg-zinc-950 dark:text-zinc-100">
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
          {/* Header */}
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/80 pb-6 dark:border-zinc-800/80">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="h-3 w-3 rounded-full bg-gradient-to-tr from-sky-500 to-emerald-400" />
                <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                  TokenMeter
                </h1>
                <span className="rounded-full bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-600 dark:bg-sky-400/10 dark:text-sky-300">
                  Gemini Analytics
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Local token counting and estimated cost tracking for Google Gemini.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <ExportReportDropdown
                conversations={conversations}
                models={models}
                totalMessages={summary.totalMessages}
              />

              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                title={isDark ? 'Light theme' : 'Dark theme'}
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 cursor-pointer dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {isDark ? 'Light theme' : 'Dark theme'}
              </button>

              <button
                type="button"
                onClick={handleClear}
                className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-600 transition-colors hover:border-red-300 hover:text-red-600 cursor-pointer dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-red-500/40 dark:hover:text-red-400"
              >
                Clear history
              </button>
            </div>
          </header>

          {/* Bento grid: All-time totals */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-emerald-500/30 bg-white p-5 shadow-xs dark:border-emerald-500/25 dark:bg-zinc-900/80">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Total Cost
              </div>
              <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatCurrencyEur(summary.totalEstimatedCostEur)}
              </div>
              <div className="mt-1 text-[11px] text-zinc-400 dark:text-zinc-500">
                All time
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/70">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Input Tokens
              </div>
              <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-sky-600 dark:text-sky-400">
                {formatNumber(summary.totalInputTokens)}
              </div>
              <div className="mt-1 text-[11px] text-zinc-400 dark:text-zinc-500">
                User prompts
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/70">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Output Tokens
              </div>
              <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatNumber(summary.totalOutputTokens)}
              </div>
              <div className="mt-1 text-[11px] text-zinc-400 dark:text-zinc-500">
                Gemini responses
                {summary.totalGeneratedImages > 0
                  ? ` · ${formatNumber(summary.totalGeneratedImages)} ${
                      summary.totalGeneratedImages === 1 ? 'image' : 'images'
                    }`
                  : ''}
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/70">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Messages &amp; Chats
              </div>
              <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                {formatNumber(summary.totalMessages)}
              </div>
              <div className="mt-1 text-[11px] text-zinc-400 dark:text-zinc-500">
                Across {formatNumber(summary.totalConversations)}{' '}
                {summary.totalConversations === 1 ? 'chat' : 'chats'}
              </div>
            </div>
          </section>

          {/* Real-world cost & eco equivalents (Dashboard only) */}
          <UsageEquivalentsCard
            totalCostUsd={totalCostUsd}
            totalTokens={summary.totalTokens}
            coffeePriceUsd={coffeePriceUsd}
            onSaveCoffeePriceUsd={saveCoffeePriceUsd}
          />

          {/* Split: Current (latest) chat and Period Totals + Input/Output balance */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Current / latest active chat */}
            <section className="rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs lg:col-span-5 dark:border-zinc-800/90 dark:bg-zinc-900/70">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Current Chat
                </h2>
                <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                  Latest active
                </span>
              </div>

              {latestConversation ? (
                <div className="mt-4 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {formatConversationTitle(latestConversation.title)}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                        {latestConversation.selectedModelId}
                        {(latestConversation.totalGeneratedImages ?? 0) > 0
                          ? ` · ${formatNumber(latestConversation.totalGeneratedImages ?? 0)} ${
                              latestConversation.totalGeneratedImages === 1 ? 'image' : 'images'
                            }`
                          : ''}
                      </div>
                    </div>
                    <div className="shrink-0 font-mono text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatCurrencyEur(latestConversation.totalCostEur)}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950/60">
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Input
                      </div>
                      <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-sky-600 dark:text-sky-400">
                        {formatNumber(latestConversation.inputTokens)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950/60">
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Output
                      </div>
                      <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatNumber(latestConversation.outputTokens)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950/60">
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Messages
                      </div>
                      <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                        {formatNumber(
                          latestConversation.userMessages +
                            latestConversation.aiResponses
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
                  Open Google Gemini to see stats for your active chat.
                </p>
              )}
            </section>

            {/* Period Totals + Visual Input / Output balance */}
            <section className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs lg:col-span-7 dark:border-zinc-800/90 dark:bg-zinc-900/70">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Spend by Period
                </h2>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950/60">
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Today
                    </div>
                    <div className="mt-1 font-mono text-base font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                      {formatCurrencyEur(summary.periods.todayEur)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950/60">
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      7 Days
                    </div>
                    <div className="mt-1 font-mono text-base font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                      {formatCurrencyEur(summary.periods.thisWeekEur)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950/60">
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      30 Days
                    </div>
                    <div className="mt-1 font-mono text-base font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                      {formatCurrencyEur(summary.periods.thisMonthEur)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950/60">
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      All Time
                    </div>
                    <div className="mt-1 font-mono text-base font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatCurrencyEur(summary.periods.allTimeEur)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Input / Output balance */}
              <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-800/80">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-sky-600 dark:text-sky-400">
                    Input {totalTokens > 0 ? `${inputPct}%` : '0%'}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                    Total {formatNumber(totalTokens)} tokens
                  </span>
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">
                    Output {totalTokens > 0 ? `${outputPct}%` : '0%'}
                  </span>
                </div>
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                  {totalTokens > 0 && (
                    <>
                      <div
                        style={{ width: `${inputPct}%` }}
                        className="h-full bg-sky-500 transition-all duration-300 dark:bg-sky-400"
                      />
                      <div
                        style={{ width: `${outputPct}%` }}
                        className="h-full bg-emerald-500 transition-all duration-300 dark:bg-emerald-400"
                      />
                    </>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* 7-day chart */}
          <UsageChart data={summary.last7Days} />

          {/* Gemini model pricing settings */}
          <PricingSettings models={models} onSaveModels={saveModels} />

          {/* Gemini conversation history */}
          <section className="rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/70">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Conversation History ({conversations.length})
            </h2>

            {conversations.length === 0 ? (
              <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                No saved conversations yet. Open Google Gemini and your usage stats will appear here automatically.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200 text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                      <th className="pb-2.5 pr-4">Conversation</th>
                      <th className="pb-2.5 pr-4">Model</th>
                      <th className="pb-2.5 pr-4">Messages</th>
                      <th className="pb-2.5 pr-4">Tokens (In / Out)</th>
                      <th className="pb-2.5 text-right">Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                    {conversations.map((conv) => (
                      <tr
                        key={conv.conversationId}
                        className="transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/30"
                      >
                        <td className="max-w-xs truncate py-3 pr-4 font-medium text-zinc-900 dark:text-zinc-200">
                          {formatConversationTitle(conv.title)}
                        </td>
                        <td className="py-3 pr-4 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          {conv.selectedModelId}
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                          {conv.userMessages} / {conv.aiResponses}
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                          {formatNumber(conv.inputTokens)} /{' '}
                          {formatNumber(conv.outputTokens)}
                        </td>
                        <td className="py-3 text-right font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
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
    </div>
  );
};
