import React, { useEffect, useState } from 'react';
import { DEFAULT_USD_TO_EUR_RATE } from '../../services/pricing/currency';
import { ModelPricing } from '../../types/pricing';

interface PricingSettingsProps {
  models: ModelPricing[];
  onSaveModels: (models: ModelPricing[]) => Promise<void>;
}

export const PricingSettings: React.FC<PricingSettingsProps> = ({
  models,
  onSaveModels,
}) => {
  const [draftModels, setDraftModels] = useState<ModelPricing[]>(models);
  const [newModelName, setNewModelName] = useState('');
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setDraftModels(models);
  }, [models]);

  const handleFieldChange = (
    id: string,
    field: 'inputPricePer1MUsd' | 'outputPricePer1MUsd' | 'usdToEurRate',
    rawValue: string
  ) => {
    const numeric = Number.parseFloat(rawValue);
    const safeValue = Number.isFinite(numeric) && numeric >= 0 ? numeric : 0;

    setDraftModels((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const updated = {
          ...m,
          [field]: safeValue,
          lastUpdated: new Date().toISOString().slice(0, 10),
        };
        updated.isConfigured =
          updated.inputPricePer1MUsd > 0 || updated.outputPricePer1MUsd > 0;
        return updated;
      })
    );
  };

  const handleAddModel = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newModelName.trim();
    if (!trimmedName) return;

    const slug = `gemini-${trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;

    const created: ModelPricing = {
      id: slug,
      provider: 'Gemini',
      modelName: trimmedName,
      inputPricePer1MUsd: 0,
      outputPricePer1MUsd: 0,
      usdToEurRate: DEFAULT_USD_TO_EUR_RATE,
      lastUpdated: new Date().toISOString().slice(0, 10),
      isConfigured: false,
      pricingNote: 'Пользовательская модель Gemini.',
    };

    setDraftModels((prev) => [...prev, created]);
    setNewModelName('');
  };

  const handleSave = async () => {
    await onSaveModels(draftModels);
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 2500);
  };

  return (
    <section className="rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/70">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Тарифы моделей Gemini
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Цена за 1,000,000 токенов в USD и курс конвертации USD → EUR.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {savedBanner && (
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Тарифы сохранены
            </span>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 cursor-pointer dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
          >
            Сохранить тарифы
          </button>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-200 text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
              <th className="pb-2.5 pr-4">Модель</th>
              <th className="pb-2.5 pr-4">Input ($ / 1M)</th>
              <th className="pb-2.5 pr-4">Output ($ / 1M)</th>
              <th className="pb-2.5 pr-4">USD → EUR</th>
              <th className="pb-2.5">Статус</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
            {draftModels.map((model) => (
              <tr key={model.id}>
                <td className="py-3 pr-4">
                  <div className="font-medium text-zinc-900 dark:text-zinc-100">
                    {model.modelName}
                  </div>
                  <div className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                    {model.id}
                  </div>
                </td>
                <td className="py-3 pr-4">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={model.inputPricePer1MUsd}
                    onChange={(e) =>
                      handleFieldChange(
                        model.id,
                        'inputPricePer1MUsd',
                        e.target.value
                      )
                    }
                    className="w-24 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono tabular-nums text-zinc-900 outline-none transition-colors focus:border-sky-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-sky-400"
                  />
                </td>
                <td className="py-3 pr-4">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={model.outputPricePer1MUsd}
                    onChange={(e) =>
                      handleFieldChange(
                        model.id,
                        'outputPricePer1MUsd',
                        e.target.value
                      )
                    }
                    className="w-24 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono tabular-nums text-zinc-900 outline-none transition-colors focus:border-sky-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-sky-400"
                  />
                </td>
                <td className="py-3 pr-4">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={model.usdToEurRate}
                    onChange={(e) =>
                      handleFieldChange(
                        model.id,
                        'usdToEurRate',
                        e.target.value
                      )
                    }
                    className="w-24 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono tabular-nums text-zinc-900 outline-none transition-colors focus:border-sky-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-sky-400"
                  />
                </td>
                <td className="py-3">
                  {model.isConfigured ? (
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                      Настроен
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                      Не задан
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Добавление новой модели Gemini */}
      <form
        onSubmit={handleAddModel}
        className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-4 dark:border-zinc-800/80"
      >
        <input
          type="text"
          placeholder="Добавить модель Gemini (например, Gemini 2.5 Flash-Lite)"
          value={newModelName}
          onChange={(e) => setNewModelName(e.target.value)}
          className="min-w-[240px] flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 placeholder-zinc-400 outline-none transition-colors focus:border-sky-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder-zinc-500 dark:focus:border-sky-400"
        />

        <button
          type="submit"
          className="rounded-xl border border-zinc-200 bg-zinc-100 px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-200 cursor-pointer dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
        >
          + Добавить модель
        </button>
      </form>
    </section>
  );
};
