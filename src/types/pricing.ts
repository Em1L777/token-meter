import { ProviderType } from './widget';

export interface ModelPricing {
  id: string;
  provider: ProviderType;
  modelName: string;
  /** Цена в USD за 1 000 000 входящих токенов */
  inputPricePer1MUsd: number;
  /** Цена в USD за 1 000 000 исходящих токенов */
  outputPricePer1MUsd: number;
  /** Price in USD per generated output image */
  imageOutputPriceUsd?: number;
  /** Курс конвертации USD -> EUR для этой конфигурации */
  usdToEurRate: number;
  /** Дата последнего обновления тарифа (YYYY-MM-DD) */
  lastUpdated: string;
  /** Подтверждён/настроен ли тариф (false, если цена требует ручной настройки) */
  isConfigured: boolean;
  /** Пояснение о статусе тарифа */
  pricingNote?: string;
}

export interface CostCalculationInput {
  inputTokens: number;
  outputTokens: number;
  generatedImageCount?: number;
  pricing: ModelPricing;
}

export interface CostCalculationResult {
  inputCostUsd: number;
  outputCostUsd: number;
  textOutputCostUsd?: number;
  imageOutputCostUsd?: number;
  totalCostUsd: number;
  inputCostEur: number;
  outputCostEur: number;
  totalCostEur: number;
  isConfigured: boolean;
}