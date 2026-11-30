import React from 'react';
import { WidgetMetrics } from '../../types/widget';
import { formatCurrencyEur } from '../../utils/format-currency';
import { formatNumber } from '../../utils/format-number';

interface ExpandedWidgetProps {
  metrics: WidgetMetrics;
  onModelChange: (modelId: string) => void;
  onCollapse: () => void;
}

export const ExpandedWidget: React.FC<ExpandedWidgetProps> = ({
  metrics,
  onModelChange,
  onCollapse,
}) => {
  const selectedModel = metrics.availableModels.find(
    (m) => m.id === metrics.selectedModelId
  );

  return (
    <div className="w-72 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/95 text-zinc-100 shadow-2xl shadow-black/60 backdrop-blur-md select-none">
      {/* Шапка (также служит ручкой для перетаскивания) */}
      <div
        data-drag-handle="true"
        className="flex items-start justify-between border-b border-zinc-800/90 bg-zinc-950/60 px-4 py-3 cursor-grab active:cursor-grabbing"
      >
        <div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <h2 className="text-xs font-bold tracking-wider text-zinc-100 uppercase">
              TOKENMETER
            </h2>
          </div>
          <p className="mt-0.5 text-[11px] text-zinc-400">
            Personal AI Usage Tracker
          </p>
        </div>

        <button
          type="button"
          onClick={onCollapse}
          title="Свернуть виджет"
          className="rounded-lg p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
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

      {/* Предупреждение при изменении DOM или отсутствии тарифа */}
      {metrics.domWarning && (
        <div className="border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-[11px] text-amber-300">
          {metrics.domWarning}
        </div>
      )}

      <div className="space-y-3 p-4 text-xs">
        {/* CURRENT CHAT */}
        <section className="rounded-xl border border-zinc-800/80 bg-zinc-950/50 p-3">
          <div className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
            CURRENT CHAT
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-zinc-400">Estimated Cost</span>
            <span className="font-mono text-lg font-bold text-emerald-400">
              {formatCurrencyEur(metrics.totalCostEur)}
            </span>
          </div>
        </section>

        {/* TOKEN USAGE */}
        <section className="space-y-1">
          <div className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
            TOKEN USAGE
          </div>
          <div className="flex justify-between text-zinc-300">
            <span className="text-zinc-400">Input Tokens:</span>
            <span className="font-mono">{formatNumber(metrics.inputTokens)}</span>
          </div>
          <div className="flex justify-between text-zinc-300">
            <span className="text-zinc-400">Output Tokens:</span>
            <span className="font-mono">{formatNumber(metrics.outputTokens)}</span>
          </div>
          <div className="flex justify-between border-t border-zinc-800/70 pt-1 font-medium text-zinc-100">
            <span>Total Tokens:</span>
            <span className="font-mono">{formatNumber(metrics.totalTokens)}</span>
          </div>
        </section>

        {/* MESSAGES & COST BREAKDOWN в две колонки */}
        <div className="grid grid-cols-2 gap-3 border-t border-zinc-800/80 pt-2.5">
          <section className="space-y-1">
            <div className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
              MESSAGES
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-zinc-400">User:</span>
              <span className="font-mono text-zinc-200">
                {formatNumber(metrics.userMessages)}
              </span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-zinc-400">AI:</span>
              <span className="font-mono text-zinc-200">
                {formatNumber(metrics.aiResponses)}
              </span>
            </div>
          </section>

          <section className="space-y-1 border-l border-zinc-800/80 pl-3">
            <div className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
              COST BREAKDOWN
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-zinc-400">Input:</span>
              <span className="font-mono text-zinc-200">
                {formatCurrencyEur(metrics.inputCostEur)}
              </span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-zinc-400">Output:</span>
              <span className="font-mono text-zinc-200">
                {formatCurrencyEur(metrics.outputCostEur)}
              </span>
            </div>
          </section>
        </div>

        {/* PROVIDER, MODEL, ESTIMATION MODE */}
        <section className="space-y-2 border-t border-zinc-800/80 pt-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
              PROVIDER
            </span>
            <span className="rounded bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-200">
              {metrics.provider}
            </span>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                MODEL
              </span>
              {selectedModel && !selectedModel.isConfigured && (
                <span className="text-[10px] text-amber-400">
                  Тариф не задан
                </span>
              )}
            </div>
            <select
              value={metrics.selectedModelId}
              onChange={(e) => onModelChange(e.target.value)}
              className="w-full rounded-lg border border-zinc-700/80 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 outline-none transition-colors focus:border-emerald-500 cursor-pointer"
            >
              {metrics.availableModels.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between pt-0.5 text-[11px]">
            <span className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
              ESTIMATION MODE
            </span>
            <span className="text-zinc-400">Approximate</span>
          </div>
        </section>
      </div>
    </div>
  );
};