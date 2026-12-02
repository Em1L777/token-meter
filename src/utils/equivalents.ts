export const DEFAULT_COFFEE_PRICE_USD = 2.5;
export const MIN_COFFEE_PRICE_USD = 0.1;

/**
 * Conservative client-side eco-footprint heuristics:
 * - ~0.2 Wh per 1,000 tokens
 * - 10W LED bulb = 10 Wh per 60 minutes (1 Wh = 6 minutes)
 * - ~0.4 g CO2 per Wh
 */
export const WH_PER_1K_TOKENS = 0.2;
export const LED_BULB_WATTS = 10;
export const CO2_GRAMS_PER_WH = 0.4;
export const AI_PRO_MONTHLY_USD = 20;
export const CASUAL_LUNCH_USD = 15;

export type CostEquivalentTier = 'zero' | 'micro' | 'coffee' | 'meal' | 'milestone';

export interface CostEquivalentResult {
  tier: CostEquivalentTier;
  totalCostUsd: number;
  coffeePriceUsd: number;
  coffeeCount: number;
  /** Formatted coffee & tier summary, e.g. "≈ 2.4 espressos" */
  costLabel: string;
}

export interface EcoFootprintResult {
  totalTokens: number;
  energyWh: number;
  ledMinutes: number;
  co2Grams: number;
  /** Formatted eco summary, e.g. "~14 min of a 10W LED bulb (~2.3g CO₂)" */
  ecoLabel: string;
}

export interface UsageEquivalentsResult {
  cost: CostEquivalentResult;
  eco: EcoFootprintResult;
  /** Combined single-line summary for compact dashboard display */
  combinedLabel: string;
}

export function normalizeCoffeePriceUsd(price: number): number {
  if (!Number.isFinite(price) || price < MIN_COFFEE_PRICE_USD) {
    return DEFAULT_COFFEE_PRICE_USD;
  }
  return Math.round(price * 100) / 100;
}

export function calculateCostEquivalent(
  totalCostUsd: number,
  coffeePriceUsd: number = DEFAULT_COFFEE_PRICE_USD
): CostEquivalentResult {
  const safeCost = Number.isFinite(totalCostUsd) && totalCostUsd > 0 ? totalCostUsd : 0;
  const safeCoffeePrice = normalizeCoffeePriceUsd(coffeePriceUsd);
  const coffeeCount = safeCost / safeCoffeePrice;

  if (safeCost === 0) {
    return {
      tier: 'zero',
      totalCostUsd: 0,
      coffeePriceUsd: safeCoffeePrice,
      coffeeCount: 0,
      costLabel: 'No spend yet — 0 espressos',
    };
  }

  if (safeCost < 1.0) {
    return {
      tier: 'micro',
      totalCostUsd: safeCost,
      coffeePriceUsd: safeCoffeePrice,
      coffeeCount,
      costLabel: `≈ ${coffeeCount.toFixed(2)} espressos · less than a pack of gum`,
    };
  }

  if (safeCost < 15.0) {
    return {
      tier: 'coffee',
      totalCostUsd: safeCost,
      coffeePriceUsd: safeCoffeePrice,
      coffeeCount,
      costLabel: `≈ ${coffeeCount.toFixed(1)} espressos`,
    };
  }

  if (safeCost < 50.0) {
    const lunches = Math.max(1, Math.round(safeCost / CASUAL_LUNCH_USD));
    const lunchLabel = lunches === 1 ? '1 casual lunch' : `${lunches} casual lunches`;
    return {
      tier: 'meal',
      totalCostUsd: safeCost,
      coffeePriceUsd: safeCoffeePrice,
      coffeeCount,
      costLabel: `≈ ${coffeeCount.toFixed(1)} espressos · ~${lunchLabel}`,
    };
  }

  const aiProMonths = safeCost / AI_PRO_MONTHLY_USD;
  const espressoText =
    coffeeCount >= 10 ? `${Math.floor(coffeeCount)}+` : coffeeCount.toFixed(1);
  return {
    tier: 'milestone',
    totalCostUsd: safeCost,
    coffeePriceUsd: safeCoffeePrice,
    coffeeCount,
    costLabel: `≈ ${espressoText} espressos · ~${aiProMonths.toFixed(1)} months of AI Pro`,
  };
}

export function calculateEcoFootprint(totalTokens: number): EcoFootprintResult {
  const safeTokens = Number.isFinite(totalTokens) && totalTokens > 0 ? totalTokens : 0;
  const energyWh = (safeTokens / 1000) * WH_PER_1K_TOKENS;
  const ledMinutes = (energyWh / LED_BULB_WATTS) * 60;
  const co2Grams = energyWh * CO2_GRAMS_PER_WH;

  if (safeTokens === 0) {
    return {
      totalTokens: 0,
      energyWh: 0,
      ledMinutes: 0,
      co2Grams: 0,
      ecoLabel: '0 min of a 10W LED bulb (0g CO₂)',
    };
  }

  const minutesText =
    ledMinutes < 1 ? ledMinutes.toFixed(1) : String(Math.round(ledMinutes));
  const co2Text =
    co2Grams < 0.1
      ? co2Grams.toFixed(2)
      : co2Grams < 10
        ? co2Grams.toFixed(1)
        : String(Math.round(co2Grams));

  return {
    totalTokens: safeTokens,
    energyWh,
    ledMinutes,
    co2Grams,
    ecoLabel: `~${minutesText} min of a 10W LED bulb (~${co2Text}g CO₂)`,
  };
}

export function calculateUsageEquivalents(params: {
  totalCostUsd: number;
  totalTokens: number;
  coffeePriceUsd?: number;
}): UsageEquivalentsResult {
  const cost = calculateCostEquivalent(params.totalCostUsd, params.coffeePriceUsd);
  const eco = calculateEcoFootprint(params.totalTokens);

  const combinedLabel =
    cost.tier === 'zero' && eco.totalTokens === 0
      ? cost.costLabel
      : `${cost.costLabel} · ${eco.ecoLabel}`;

  return {
    cost,
    eco,
    combinedLabel,
  };
}
