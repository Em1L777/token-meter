import { ModelPricing } from '../../types/pricing';
import { ProviderType } from '../../types/widget';
import { DEFAULT_USD_TO_EUR_RATE } from './currency';

export const DEFAULT_MODELS: ModelPricing[] = [
  {
    id: 'gpt-6',
    provider: 'ChatGPT',
    modelName: 'OpenAI GPT-6',
    inputPricePer1MUsd: 0,
    outputPricePer1MUsd: 0,
    usdToEurRate: DEFAULT_USD_TO_EUR_RATE,
    lastUpdated: '2026-11-30',
    isConfigured: false,
    pricingNote: 'Официальный публичный тариф не подтверждён — задайте цены вручную в настройках.',
  },
  {
    id: 'gemini-4-hydrogen',
    provider: 'Gemini',
    modelName: 'Google Gemini 4 Hydrogen',
    inputPricePer1MUsd: 0,
    outputPricePer1MUsd: 0,
    usdToEurRate: DEFAULT_USD_TO_EUR_RATE,
    lastUpdated: '2026-11-30',
    isConfigured: false,
    pricingNote: 'Официальный публичный тариф не подтверждён — задайте цены вручную в настройках.',
  },
];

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