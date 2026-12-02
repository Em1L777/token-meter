import React, { useEffect, useState } from 'react';
import {
  calculateUsageEquivalents,
  DEFAULT_COFFEE_PRICE_USD,
  MIN_COFFEE_PRICE_USD,
} from '../../utils/equivalents';

interface UsageEquivalentsCardProps {
  totalCostUsd: number;
  totalTokens: number;
  coffeePriceUsd: number;
  onSaveCoffeePriceUsd: (priceUsd: number) => Promise<number>;
}

const APPROXIMATION_TOOLTIP =
  'Client-side approximations based on your total USD spend and tokens (~0.2 Wh per 1,000 tokens, 10W LED bulb, ~0.4g CO₂/Wh).';

export const UsageEquivalentsCard: React.FC<UsageEquivalentsCardProps> = ({
  totalCostUsd,
  totalTokens,
  coffeePriceUsd,
  onSaveCoffeePriceUsd,
}) => {
  const [isEditingPrice, setIsEditingPrice] = useState(false);
  const [draftPrice, setDraftPrice] = useState(coffeePriceUsd.toFixed(2));
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEditingPrice) {
      setDraftPrice(coffeePriceUsd.toFixed(2));
      setValidationError(null);
    }
  }, [coffeePriceUsd, isEditingPrice]);

  const equivalents = calculateUsageEquivalents({
    totalCostUsd,
    totalTokens,
    coffeePriceUsd,
  });

  const isDefaultPrice = Math.abs(coffeePriceUsd - DEFAULT_COFFEE_PRICE_USD) < 0.001;

  const handleTogglePreset = async () => {
    if (isDefaultPrice) {
      setIsEditingPrice(true);
      setDraftPrice(coffeePriceUsd.toFixed(2));
      setValidationError(null);
      return;
    }
    await onSaveCoffeePriceUsd(DEFAULT_COFFEE_PRICE_USD);
    setIsEditingPrice(false);
    setValidationError(null);
  };

  const handleSaveCustomPrice = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseFloat(draftPrice);
    if (!Number.isFinite(parsed) || parsed < MIN_COFFEE_PRICE_USD) {
      setValidationError(`Enter at least $${MIN_COFFEE_PRICE_USD.toFixed(2)}`);
      return;
    }
    setValidationError(null);
    await onSaveCoffeePriceUsd(parsed);
    setIsEditingPrice(false);
  };

  return (
    <section
      aria-label="Real-world cost and eco equivalents"
      className="rounded-2xl border border-zinc-200/90 bg-white px-5 py-4 shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/70"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Real-World &amp; Eco Equivalents
            </span>
            <span
              title={APPROXIMATION_TOOLTIP}
              aria-label={APPROXIMATION_TOOLTIP}
              className="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full border border-zinc-300 text-[10px] font-semibold text-zinc-500 dark:border-zinc-700 dark:text-zinc-400"
            >
              i
            </span>
          </div>

          <p className="mt-1.5 text-sm font-medium text-zinc-900 dark:text-zinc-100">
            {equivalents.cost.costLabel}
            {totalTokens > 0 && (
              <span className="text-zinc-500 dark:text-zinc-400">
                {' · '}
                {equivalents.eco.ecoLabel}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isEditingPrice ? (
            <>
              <button
                type="button"
                onClick={handleTogglePreset}
                title={
                  isDefaultPrice
                    ? 'Switch to a custom espresso price'
                    : 'Reset to default $2.50 espresso price'
                }
                className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 cursor-pointer dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {isDefaultPrice
                  ? `Espresso: $${DEFAULT_COFFEE_PRICE_USD.toFixed(2)}`
                  : `Custom: $${coffeePriceUsd.toFixed(2)} (Reset)`}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftPrice(coffeePriceUsd.toFixed(2));
                  setValidationError(null);
                  setIsEditingPrice(true);
                }}
                className="rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 cursor-pointer dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                Edit price
              </button>
            </>
          ) : (
            <form onSubmit={handleSaveCustomPrice} className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                <span>Espresso $</span>
                <input
                  type="number"
                  step="0.1"
                  min={MIN_COFFEE_PRICE_USD}
                  value={draftPrice}
                  onChange={(e) => {
                    setDraftPrice(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  aria-label="Espresso price in USD"
                  className="w-20 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-xs tabular-nums text-zinc-900 outline-none focus:border-sky-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-sky-400"
                />
              </label>
              <button
                type="submit"
                className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-zinc-800 cursor-pointer dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsEditingPrice(false);
                  setValidationError(null);
                }}
                className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 cursor-pointer dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
            </form>
          )}
        </div>
      </div>

      {validationError && (
        <p className="mt-2 text-xs text-red-600 dark:text-red-400" role="alert">
          {validationError}
        </p>
      )}
    </section>
  );
};
