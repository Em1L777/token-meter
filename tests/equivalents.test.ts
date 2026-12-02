import { describe, expect, it } from 'vitest';
import {
  calculateCostEquivalent,
  calculateEcoFootprint,
  calculateUsageEquivalents,
  DEFAULT_COFFEE_PRICE_USD,
  normalizeCoffeePriceUsd,
} from '../src/utils/equivalents';

describe('equivalents', () => {
  describe('calculateCostEquivalent', () => {
    it('formats zero spend tier', () => {
      const result = calculateCostEquivalent(0);
      expect(result.tier).toBe('zero');
      expect(result.coffeeCount).toBe(0);
      expect(result.costLabel).toBe('No spend yet — 0 espressos');
    });

    it('formats micro spend tier (< $1.00) with fractional espresso and micro-item', () => {
      const result = calculateCostEquivalent(0.625);
      expect(result.tier).toBe('micro');
      expect(result.coffeeCount).toBeCloseTo(0.25, 5);
      expect(result.costLabel).toBe('≈ 0.25 espressos · less than a pack of gum');
    });

    it('formats mid spend tier ($1.00 - $14.99) focusing on coffee count', () => {
      const result = calculateCostEquivalent(6.0);
      expect(result.tier).toBe('coffee');
      expect(result.coffeeCount).toBeCloseTo(2.4, 5);
      expect(result.costLabel).toBe('≈ 2.4 espressos');
    });

    it('formats meal tier ($15.00 - $49.99) with coffee count and casual lunch', () => {
      const result = calculateCostEquivalent(15.0);
      expect(result.tier).toBe('meal');
      expect(result.coffeeCount).toBeCloseTo(6.0, 5);
      expect(result.costLabel).toBe('≈ 6.0 espressos · ~1 casual lunch');
    });

    it('formats high spend milestone tier (>= $50.00)', () => {
      const result = calculateCostEquivalent(50.0);
      expect(result.tier).toBe('milestone');
      expect(result.coffeeCount).toBeCloseTo(20, 5);
      expect(result.costLabel).toBe('≈ 20+ espressos · ~2.5 months of AI Pro');
    });

    it('recalculates coffee count using custom coffeePriceUsd', () => {
      const result = calculateCostEquivalent(10.0, 5.0);
      expect(result.coffeePriceUsd).toBe(5.0);
      expect(result.coffeeCount).toBeCloseTo(2.0, 5);
      expect(result.costLabel).toBe('≈ 2.0 espressos');
    });

    it('falls back to default coffeePriceUsd when below minimum (0.1)', () => {
      expect(normalizeCoffeePriceUsd(0.05)).toBe(DEFAULT_COFFEE_PRICE_USD);
      expect(normalizeCoffeePriceUsd(-1)).toBe(DEFAULT_COFFEE_PRICE_USD);
      expect(normalizeCoffeePriceUsd(Number.NaN)).toBe(DEFAULT_COFFEE_PRICE_USD);
      expect(normalizeCoffeePriceUsd(0.1)).toBe(0.1);
    });
  });

  describe('calculateEcoFootprint', () => {
    it('returns zero metrics when token count is 0', () => {
      const eco = calculateEcoFootprint(0);
      expect(eco.energyWh).toBe(0);
      expect(eco.ledMinutes).toBe(0);
      expect(eco.co2Grams).toBe(0);
      expect(eco.ecoLabel).toBe('0 min of a 10W LED bulb (0g CO₂)');
    });

    it('computes LED bulb minutes and g CO2 from total tokens', () => {
      // 10,000 tokens * 0.2 Wh / 1,000 = 2.0 Wh
      // 2.0 Wh / 10W * 60 min = 12 min
      // 2.0 Wh * 0.4 g/Wh = 0.8 g CO2
      const eco = calculateEcoFootprint(10_000);
      expect(eco.energyWh).toBeCloseTo(2.0, 6);
      expect(eco.ledMinutes).toBeCloseTo(12, 6);
      expect(eco.co2Grams).toBeCloseTo(0.8, 6);
      expect(eco.ecoLabel).toBe('~12 min of a 10W LED bulb (~0.8g CO₂)');
    });
  });

  describe('calculateUsageEquivalents', () => {
    it('combines cost and eco labels cleanly', () => {
      const combined = calculateUsageEquivalents({
        totalCostUsd: 4.5,
        totalTokens: 10_000,
        coffeePriceUsd: 2.5,
      });
      expect(combined.combinedLabel).toBe(
        '≈ 1.8 espressos · ~12 min of a 10W LED bulb (~0.8g CO₂)'
      );
    });
  });
});
