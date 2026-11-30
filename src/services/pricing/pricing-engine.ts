import { CostCalculationInput, CostCalculationResult } from '../../types/pricing';
import { convertUsdToEur } from './currency';

const TOKENS_PER_MILLION = 1_000_000;

/**
 * Рассчитывает условную стоимость входящих и исходящих токенов в USD и EUR.
 * Формула: Cost = (Input Tokens / 1,000,000 × Input Price) + (Output Tokens / 1,000,000 × Output Price)
 */
export function calculateTokenCost(input: CostCalculationInput): CostCalculationResult {
  const safeInputTokens =
    Number.isFinite(input.inputTokens) && input.inputTokens > 0
      ? input.inputTokens
      : 0;
  const safeOutputTokens =
    Number.isFinite(input.outputTokens) && input.outputTokens > 0
      ? input.outputTokens
      : 0;

  const inputPrice = Math.max(0, input.pricing.inputPricePer1MUsd || 0);
  const outputPrice = Math.max(0, input.pricing.outputPricePer1MUsd || 0);

  const inputCostUsd = (safeInputTokens / TOKENS_PER_MILLION) * inputPrice;
  const outputCostUsd = (safeOutputTokens / TOKENS_PER_MILLION) * outputPrice;
  const totalCostUsd = inputCostUsd + outputCostUsd;

  const rate = input.pricing.usdToEurRate;
  const inputCostEur = convertUsdToEur(inputCostUsd, rate);
  const outputCostEur = convertUsdToEur(outputCostUsd, rate);
  const totalCostEur = inputCostEur + outputCostEur;

  return {
    inputCostUsd,
    outputCostUsd,
    totalCostUsd,
    inputCostEur,
    outputCostEur,
    totalCostEur,
    isConfigured: input.pricing.isConfigured,
  };
}