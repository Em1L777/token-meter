import React, { useEffect, useState } from 'react';
import { DEFAULT_USD_TO_EUR_RATE } from '../../services/pricing/currency';
import { ModelPricing } from '../../types/pricing';
import { ProviderType } from '../../types/widget';

interface PricingSettingsProps {
  models: ModelPricing[];
  onSaveModels: (models: ModelPricing[]) => Promise<void>;
}

export const PricingSettings: React.FC<PricingSettingsProps> = ({
  models,
  onSaveModels,
}) => {
  const [draftModels, setDraftModels] = useState<ModelPricing[]>(models);
  const [newProvider, setNewProvider] = useState<ProviderType>('ChatGPT');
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

    const slug = `${newProvider.toLowerCase()}-${trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;

    const created: ModelPricing = {
      id: slug,
      provider: newProvider,
      modelName: trimmedName,
      inputPricePer1MUsd: 0,
      outputPricePer1MUsd: 0,
      usdToEurRate: DEFAULT_USD_TO_EUR_RATE,
      lastUpdated: new Date().toISOString().slice(0, 10),
      isConfigured: false,
      pricingNote: 'Пользовательская модель.',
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
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            Pricing Configuration (Тарифы моделей)
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Укажите условную цену за 1,000,000 токенов в USD и курс USD → EUR.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {savedBanner && (
            <span className="text-xs font-medium text-emerald-400">
              Тарифы сохранены
            </span>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 cursor-pointer"
          >
            Сохранить тарифы
          </button>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-400">
              <th className="pb-2.5 pr-4">Провайдер</th>
              <th className="pb-2.5 pr-4">Модель</th>
              <th className="pb-2.5 pr-4">Input ($ / 1M)</th>
              <th className="pb-2.5 pr-4">Output ($ / 1M)</th>
              <th className="pb-2.5 pr-4">Курс USD → EUR</th>
              <th className="pb-2.5">Статус</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {draftModels.map((model) => (
              <tr key={model.id}>
                <td className="py-3 pr-4 font-medium text-zinc-300">
                  {model.provider}
                </td>
                <td className="py-3 pr-4">
                  <div className="font-medium text-zinc-100">
                    {model.modelName}
                  </div>
                  <div className="font-mono text-[10px] text-zinc-500">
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
                    className="w-24 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 font-mono text-zinc-100 outline-none focus:border-emerald-500"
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
                    className="w-24 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 font-mono text-zinc-100 outline-none focus:border-emerald-500"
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
                    className="w-24 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 font-mono text-zinc-100 outline-none focus:border-emerald-500"
                  />
                </td>
                <td className="py-3">
                  {model.isConfigured ? (
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
                      Настроен
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                      Не задан
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Добавление новой модели */}
      <form
        onSubmit={handleAddModel}
        className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-4"
      >
        <select
          value={newProvider}
          onChange={(e) => setNewProvider(e.target.value as ProviderType)}
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-emerald-500"
        >
          <option value="ChatGPT">ChatGPT</option>
          <option value="Gemini">Gemini</option>
        </select>

        <input
          type="text"
          placeholder="Название новой модели (например, GPT-6 Mini)"
          value={newModelName}
          onChange={(e) => setNewModelName(e.target.value)}
          className="min-w-[240px] flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-emerald-500"
        />

        <button
          type="submit"
          className="rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-700 cursor-pointer"
        >
          + Добавить модель
        </button>
      </form>
    </section>
  );
};