import { ModelPricing } from '../../types/pricing';
import { ProviderType } from '../../types/widget';
import { DEFAULT_USD_TO_EUR_RATE } from './currency';

export const DEFAULT_MODELS: ModelPricing[] = [
  {
    id: 'gemini-2.5-flash',
    provider: 'Gemini',
    modelName: 'Gemini 2.5 Flash',
    inputPricePer1MUsd: 0.15,
    outputPricePer1MUsd: 0.60,
    imageOutputPriceUsd: 0.039,
    usdToEurRate: DEFAULT_USD_TO_EUR_RATE,
    lastUpdated: '2026-11-30',
    isConfigured: true,
    pricingNote: 'Default pricing for Google Gemini 2.5 Flash.',
  },
  {
    id: 'gemini-2.5-pro',
    provider: 'Gemini',
    modelName: 'Gemini 2.5 Pro',
    inputPricePer1MUsd: 1.25,
    outputPricePer1MUsd: 10.0,
    imageOutputPriceUsd: 0.067,
    usdToEurRate: DEFAULT_USD_TO_EUR_RATE,
    lastUpdated: '2026-11-30',
    isConfigured: true,
    pricingNote: 'Default pricing for Google Gemini 2.5 Pro.',
  },
  {
    id: 'gemini-2.0-flash',
    provider: 'Gemini',
    modelName: 'Gemini 2.0 Flash',
    inputPricePer1MUsd: 0.10,
    outputPricePer1MUsd: 0.40,
    imageOutputPriceUsd: 0.039,
    usdToEurRate: DEFAULT_USD_TO_EUR_RATE,
    lastUpdated: '2026-11-30',
    isConfigured: true,
    pricingNote: 'Default pricing for Google Gemini 2.0 Flash.',
  },
];

/**
 * Returns the default per-image output price in USD for a given Gemini model ID.
 */
export function getDefaultImageOutputPriceUsd(modelId: string): number {
  const preset = DEFAULT_MODELS.find((m) => m.id === modelId);
  if (preset && typeof preset.imageOutputPriceUsd === 'number') {
    return preset.imageOutputPriceUsd;
  }
  return modelId.toLowerCase().includes('pro') ? 0.067 : 0.039;
}

/**
 * Возвращает список моделей для конкретного провайдера (или все модели, если не передан).
 */
export function getModelsByProvider(
  models: ModelPricing[],
  provider?: ProviderType
): ModelPricing[] {
  if (!provider) return models;
  return models.filter((model) => model.provider === provider);
}

/**
 * Находит модель по ID, а если она не найдена — возвращает первую доступную для провайдера.
 */
export function resolveModelPricing(
  models: ModelPricing[],
  modelId: string,
  fallbackProvider?: ProviderType
): ModelPricing {
  const exact = models.find((m) => m.id === modelId);
  if (exact) return exact;

  if (fallbackProvider) {
    const byProvider = models.find((m) => m.provider === fallbackProvider);
    if (byProvider) return byProvider;
  }

  return models[0] ?? DEFAULT_MODELS[0];
}