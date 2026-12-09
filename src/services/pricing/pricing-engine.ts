import { CostCalculationInput, CostCalculationResult } from '../../types/pricing';
import { TOKENS_PER_GENERATED_IMAGE } from '../tokenizer/token-counter';
import { convertUsdToEur } from './currency';

const TOKENS_PER_MILLION = 1_000_000;

/**
 * Рассчитывает условную стоимость входящих и исходящих токенов (включая сгенерированные изображения) в USD и EUR.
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
  const safeGeneratedImages =
    Number.isFinite(input.generatedImageCount) && (input.generatedImageCount ?? 0) > 0
      ? Math.floor(input.generatedImageCount ?? 0)
      : 0;

  const imageEquivalentTokens = safeGeneratedImages * TOKENS_PER_GENERATED_IMAGE;
  const textOutputTokens = Math.max(0, safeOutputTokens - imageEquivalentTokens);

  const inputPrice = Math.max(0, input.pricing.inputPricePer1MUsd || 0);
  const outputPrice = Math.max(0, input.pricing.outputPricePer1MUsd || 0);
  const imageOutputPrice = Math.max(0, input.pricing.imageOutputPriceUsd || 0);

  const inputCostUsd = (safeInputTokens / TOKENS_PER_MILLION) * inputPrice;
  const textOutputCostUsd = (textOutputTokens / TOKENS_PER_MILLION) * outputPrice;
  const imageOutputCostUsd = safeGeneratedImages * imageOutputPrice;
  const outputCostUsd = textOutputCostUsd + imageOutputCostUsd;
  const totalCostUsd = inputCostUsd + outputCostUsd;

  const rate = input.pricing.usdToEurRate;
  const inputCostEur = convertUsdToEur(inputCostUsd, rate);
  const outputCostEur = convertUsdToEur(outputCostUsd, rate);
  const totalCostEur = inputCostEur + outputCostEur;

  return {
    inputCostUsd,
    outputCostUsd,
    textOutputCostUsd,
    imageOutputCostUsd,
    totalCostUsd,
    inputCostEur,
    outputCostEur,
    totalCostEur,
    isConfigured: input.pricing.isConfigured,
  };
}