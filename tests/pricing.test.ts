import { describe, expect, it } from 'vitest';
import { convertUsdToEur } from '../src/services/pricing/currency';
import {
  DEFAULT_MODELS,
  getModelsByProvider,
  resolveModelPricing,
} from '../src/services/pricing/pricing-config';
import { calculateTokenCost } from '../src/services/pricing/pricing-engine';
import { ModelPricing } from '../src/types/pricing';

describe('Stage 4: Pricing Engine & Currency', () => {
  it('корректно переводит USD в EUR по заданному курсу', () => {
    expect(convertUsdToEur(10, 0.9)).toBeCloseTo(9.0, 6);
    expect(convertUsdToEur(0, 0.92)).toBe(0);
    expect(convertUsdToEur(-5, 0.92)).toBe(0);
  });

  it('возвращает нулевую стоимость и isConfigured=false для модели без тарифа', () => {
    const unconfiguredModel: ModelPricing = {
      id: 'gemini-custom-unconfigured',
      provider: 'Gemini',
      modelName: 'Gemini Custom',
      inputPricePer1MUsd: 0,
      outputPricePer1MUsd: 0,
      usdToEurRate: 0.92,
      lastUpdated: '2026-11-30',
      isConfigured: false,
    };

    const result = calculateTokenCost({
      inputTokens: 10_000,
      outputTokens: 5_000,
      pricing: unconfiguredModel,
    });

    expect(result.isConfigured).toBe(false);
    expect(result.totalCostUsd).toBe(0);
    expect(result.totalCostEur).toBe(0);
  });

  it('точно рассчитывает Input, Output и Total Cost по формуле из ТЗ', () => {
    const customModel: ModelPricing = {
      id: 'gemini-custom-pro',
      provider: 'Gemini',
      modelName: 'Gemini Custom Pro',
      inputPricePer1MUsd: 2.5,   // $2.50 за 1M input
      outputPricePer1MUsd: 10.0, // $10.00 за 1M output
      usdToEurRate: 0.9,
      lastUpdated: '2026-11-30',
      isConfigured: true,
    };

    // 200,000 input -> 0.2 * $2.50 = $0.50 -> €0.45
    // 50,000 output -> 0.05 * $10.00 = $0.50 -> €0.45
    // Total -> $1.00 -> €0.90
    const result = calculateTokenCost({
      inputTokens: 200_000,
      outputTokens: 50_000,
      pricing: customModel,
    });

    expect(result.isConfigured).toBe(true);
    expect(result.inputCostUsd).toBeCloseTo(0.5, 6);
    expect(result.outputCostUsd).toBeCloseTo(0.5, 6);
    expect(result.totalCostUsd).toBeCloseTo(1.0, 6);

    expect(result.inputCostEur).toBeCloseTo(0.45, 6);
    expect(result.outputCostEur).toBeCloseTo(0.45, 6);
    expect(result.totalCostEur).toBeCloseTo(0.9, 6);
  });

  it('содержит актуальные модели Gemini и безопасно обрабатывает отрицательные токены', () => {
    const geminiModels = getModelsByProvider(DEFAULT_MODELS, 'Gemini');
    expect(geminiModels.length).toBeGreaterThanOrEqual(3);
    expect(geminiModels.every((m) => m.provider === 'Gemini')).toBe(true);

    const resolved = resolveModelPricing(DEFAULT_MODELS, 'gemini-2.5-flash');
    expect(resolved.id).toBe('gemini-2.5-flash');

    const result = calculateTokenCost({
      inputTokens: -100,
      outputTokens: Number.NaN,
      pricing: { ...geminiModels[0], inputPricePer1MUsd: 5, isConfigured: true },
    });

    expect(result.totalCostUsd).toBe(0);
    expect(result.totalCostEur).toBe(0);
  });
});
