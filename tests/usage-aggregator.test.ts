import { describe, expect, it } from 'vitest';
import { buildDashboardSummary } from '../src/services/usage/usage-aggregator';
import { StoredConversation } from '../src/types/conversation';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('Stage 8: Dashboard Usage Aggregator', () => {
  it('корректно считает общие метрики и периоды (сегодня/неделя/месяц) для Gemini', () => {
    // Фиксируем опорное время: 30 ноября 2026, 15:00
    const now = new Date(2026, 10, 30, 15, 0, 0).getTime();
    const twoDaysAgo = now - 2 * DAY_MS;
    const twentyDaysAgo = now - 20 * DAY_MS;

    const conversations: StoredConversation[] = [
      {
        conversationId: 'gemini:1',
        provider: 'Gemini',
        title: 'Чат 1',
        selectedModelId: 'gemini-2.5-flash',
        inputTokens: 1000,
        outputTokens: 2000,
        totalTokens: 3000,
        userMessages: 1,
        aiResponses: 1,
        inputCostEur: 0.01,
        outputCostEur: 0.04,
        totalCostEur: 0.05,
        createdAt: twoDaysAgo,
        updatedAt: now,
        messages: [
          { id: 'm1', role: 'user', tokenCount: 1000, estimatedCostEur: 0.01, timestamp: twoDaysAgo },
          { id: 'm2', role: 'assistant', tokenCount: 2000, estimatedCostEur: 0.04, timestamp: now },
        ],
      },
      {
        conversationId: 'gemini:2',
        provider: 'Gemini',
        title: 'Чат 2',
        selectedModelId: 'gemini-2.5-pro',
        inputTokens: 500,
        outputTokens: 500,
        totalTokens: 1000,
        userMessages: 1,
        aiResponses: 1,
        inputCostEur: 0.02,
        outputCostEur: 0.08,
        totalCostEur: 0.10,
        createdAt: twentyDaysAgo,
        updatedAt: twentyDaysAgo,
        messages: [
          { id: 'g1', role: 'user', tokenCount: 500, estimatedCostEur: 0.02, timestamp: twentyDaysAgo },
          { id: 'g2', role: 'assistant', tokenCount: 500, estimatedCostEur: 0.08, timestamp: twentyDaysAgo },
        ],
      },
    ];

    const summary = buildDashboardSummary(conversations, now);

    expect(summary.totalConversations).toBe(2);
    expect(summary.totalMessages).toBe(4);
    expect(summary.totalInputTokens).toBe(1500);
    expect(summary.totalOutputTokens).toBe(2500);
    expect(summary.totalTokens).toBe(4000);
    expect(summary.totalEstimatedCostEur).toBeCloseTo(0.15, 6);

    // Сегодня: только m2 (0.04)
    expect(summary.periods.todayEur).toBeCloseTo(0.04, 6);
    // Эта неделя (7 дней): m1 (0.01) + m2 (0.04) = 0.05
    expect(summary.periods.thisWeekEur).toBeCloseTo(0.05, 6);
    // Этот месяц (30 дней): все сообщения (0.15)
    expect(summary.periods.thisMonthEur).toBeCloseTo(0.15, 6);
    expect(summary.periods.allTimeEur).toBeCloseTo(0.15, 6);

    // График содержит ровно 7 дней
    expect(summary.last7Days).toHaveLength(7);
    expect(summary.last7Days[6].totalCostEur).toBeCloseTo(0.04, 6);
  });

  it('безопасно игнорирует устаревшие записи других провайдеров', () => {
    const now = new Date(2026, 10, 30, 15, 0, 0).getTime();
    const legacyRecord = {
      conversationId: 'legacy:1',
      provider: 'LegacyProvider',
      title: 'Old chat',
      selectedModelId: 'legacy-model',
      inputTokens: 999,
      outputTokens: 999,
      totalTokens: 1998,
      userMessages: 1,
      aiResponses: 1,
      inputCostEur: 1,
      outputCostEur: 1,
      totalCostEur: 2,
      createdAt: now,
      updatedAt: now,
      messages: [],
    } as unknown as StoredConversation;

    const summary = buildDashboardSummary([legacyRecord], now);
    expect(summary.totalConversations).toBe(0);
    expect(summary.totalEstimatedCostEur).toBe(0);
    expect(summary.totalTokens).toBe(0);
  });
});
