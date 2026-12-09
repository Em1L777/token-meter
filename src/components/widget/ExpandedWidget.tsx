import React from 'react';
import { WidgetMetrics } from '../../types/widget';
import { formatCurrencyEur } from '../../utils/format-currency';
import { formatNumber } from '../../utils/format-number';

interface ExpandedWidgetProps {
  metrics: WidgetMetrics;
  onModelChange: (modelId: string) => void;
  onCollapse: () => void;
}

function formatPricePer1M(priceUsd: number): string {
  if (!Number.isFinite(priceUsd) || priceUsd <= 0) return '$0';
  return priceUsd < 1 ? `$${priceUsd.toFixed(2)}` : `$${priceUsd.toFixed(2).replace(/\.00$/, '')}`;
}

export const ExpandedWidget: React.FC<ExpandedWidgetProps> = ({
  metrics,
  onModelChange,
  onCollapse,
}) => {
  const selectedModel = metrics.availableModels.find(
    (m) => m.id === metrics.selectedModelId
  );

  const totalTokens = metrics.totalTokens;
  const inputPct = totalTokens > 0 ? Math.round((metrics.inputTokens / totalTokens) * 100) : 50;
  const outputPct = totalTokens > 0 ? 100 - inputPct : 50;
  const totalMessages = metrics.userMessages + metrics.aiResponses;

  return (
    <div className="w-80 max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-zinc-200/90 bg-white/95 text-zinc-900 shadow-2xl shadow-zinc-900/15 backdrop-blur-xl select-none dark:border-zinc-800 dark:bg-zinc-900/95 dark:text-zinc-100 dark:shadow-black/60">
      {/* Header (drag handle) */}
      <div
        data-drag-handle="true"
        className="flex items-center justify-between border-b border-zinc-200/80 bg-zinc-50/80 px-4 py-3 cursor-grab active:cursor-grabbing dark:border-zinc-800/80 dark:bg-zinc-950/60"
      >
        <div className="flex items-center gap-2">
          <span className="flex h-2.5 w-2.5 rounded-full bg-gradient-to-tr from-sky-500 to-emerald-400" />
          <span className="text-xs font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            TokenMeter
          </span>
          <span className="rounded-md bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-medium text-sky-600 dark:bg-sky-400/10 dark:text-sky-300">
            Gemini
          </span>
        </div>

        <button
          type="button"
          onClick={onCollapse}
          title="Collapse widget"
          className="rounded-lg p-1 text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-700 cursor-pointer dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-4 w-4"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M18 12H6" />
          </svg>
        </button>
      </div>

      {metrics.domWarning && (
        <div className="border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-[11px] text-amber-700 dark:text-amber-300">
          {metrics.domWarning}
        </div>
      )}

      <div className="space-y-3 p-3.5 text-xs">
        {/* Bento Hero: Current chat cost */}
        <section className="rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-3 dark:border-zinc-800/90 dark:bg-zinc-950/60">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
              Current Chat
            </span>
            <span className="font-mono text-[10px] tabular-nums text-zinc-500 dark:text-zinc-400">
              In {formatCurrencyEur(metrics.inputCostEur)} · Out {formatCurrencyEur(metrics.outputCostEur)}
            </span>
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums tracking-tight text-emerald-600 dark:text-emerald-400">
            {formatCurrencyEur(metrics.totalCostEur)}
          </div>
        </section>

        {/* Bento 3-column mini-cards */}
        <section className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/50 p-2.5 dark:border-zinc-800/80 dark:bg-zinc-950/40">
            <div className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
              Input
            </div>
            <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-sky-600 dark:text-sky-400">
              {formatNumber(metrics.inputTokens)}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/50 p-2.5 dark:border-zinc-800/80 dark:bg-zinc-950/40">
            <div className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
              Output
            </div>
            <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatNumber(metrics.outputTokens)}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/50 p-2.5 dark:border-zinc-800/80 dark:bg-zinc-950/40">
            <div className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
              Messages
            </div>
            <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {formatNumber(totalMessages)}
            </div>
          </div>
        </section>

        {/* Visual Input / Output balance */}
        <section className="rounded-xl border border-zinc-200/70 bg-zinc-50/50 p-2.5 dark:border-zinc-800/80 dark:bg-zinc-950/40">
          <div className="mb-1.5 flex items-center justify-between text-[10px]">
            <span className="font-medium text-sky-600 dark:text-sky-400">
              In {totalTokens > 0 ? `${inputPct}%` : '0%'}
            </span>
            <span className="font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
              Total {formatNumber(totalTokens)} tok
            </span>
            <span className="font-medium text-emerald-600 dark:text-emerald-400">
              Out {totalTokens > 0 ? `${outputPct}%` : '0%'}
            </span>
          </div>
          <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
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
        </section>

        {/* Gemini model selector with price per 1M */}
        <section className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
              Model
            </span>
            {selectedModel && (
              <span
                title={
                  selectedModel.imageOutputPriceUsd
                    ? `Image output: $${selectedModel.imageOutputPriceUsd.toFixed(3)}/img (1,120 tok/img)`
                    : undefined
                }
                className="font-mono tabular-nums text-zinc-500 dark:text-zinc-400"
              >
                {selectedModel.isConfigured
                  ? `${formatPricePer1M(selectedModel.inputPricePer1MUsd)} / ${formatPricePer1M(selectedModel.outputPricePer1MUsd)} per 1M`
                  : 'Pricing not set'}
              </span>
            )}
          </div>

          <select
            value={metrics.selectedModelId}
            onChange={(e) => onModelChange(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs font-medium text-zinc-900 outline-none transition-colors hover:border-zinc-300 focus:border-sky-500 cursor-pointer dark:border-zinc-700/80 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:border-zinc-600 dark:focus:border-sky-400"
          >
            {metrics.availableModels.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name} ({formatPricePer1M(model.inputPricePer1MUsd)} / {formatPricePer1M(model.outputPricePer1MUsd)})
              </option>
            ))}
          </select>
        </section>

        {/* Minimal footer */}
        <div className="flex items-center justify-between pt-0.5 text-[10px] text-zinc-400 dark:text-zinc-500">
          <span>
            {metrics.userMessages} user · {metrics.aiResponses} AI
            {(metrics.generatedImageCount ?? 0) > 0
              ? ` · ${formatNumber(metrics.generatedImageCount ?? 0)} img`
              : ''}
          </span>
          <span>Approximate · Local</span>
        </div>
      </div>
    </div>
  );
};
