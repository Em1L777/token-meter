import { StoredConversation } from '../../types/conversation';
import {
  DailySpendPoint,
  DashboardSummary,
  ProviderBreakdownItem,
} from '../../types/usage';
import { ProviderType } from '../../types/widget';

const DAY_MS = 24 * 60 * 60 * 1000;

function toLocalDateKey(timestamp: number): string {
  const d = new Date(timestamp);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatShortDateLabel(timestamp: number): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(timestamp));
}

function getStartOfLocalDay(timestamp: number): number {
  const d = new Date(timestamp);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function createEmptyProviderStats(provider: ProviderType): ProviderBreakdownItem {
  return {
    provider,
    conversationsCount: 0,
    messagesCount: 0,
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    estimatedCostEur: 0,
  };
}

/**
 * Агрегирует список сохранённых диалогов в сводку для Dashboard.
 */
export function buildDashboardSummary(
  conversations: StoredConversation[],
  now: number = Date.now()
): DashboardSummary {
  const startOfToday = getStartOfLocalDay(now);
  const startOf7DaysWindow = startOfToday - 6 * DAY_MS;
  const startOf30DaysWindow = startOfToday - 29 * DAY_MS;

  let totalEstimatedCostEur = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let totalMessages = 0;

  let todayEur = 0;
  let thisWeekEur = 0;
  let thisMonthEur = 0;

  const providers: Record<ProviderType, ProviderBreakdownItem> = {
    ChatGPT: createEmptyProviderStats('ChatGPT'),
    Gemini: createEmptyProviderStats('Gemini'),
  };

  // Инициализируем 7 дней (от 6 дней назад до сегодня включительно)
  const dailyMap = new Map<string, DailySpendPoint>();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const dayTs = startOfToday - offset * DAY_MS;
    const key = toLocalDateKey(dayTs);
    dailyMap.set(key, {
      dateKey: key,
      label: formatShortDateLabel(dayTs),
      totalCostEur: 0,
      chatGptCostEur: 0,
      geminiCostEur: 0,
      totalTokens: 0,
    });
  }

  for (const conv of conversations) {
    totalEstimatedCostEur += conv.totalCostEur;
    totalInputTokens += conv.inputTokens;
    totalOutputTokens += conv.outputTokens;
    totalMessages += conv.userMessages + conv.aiResponses;

    const providerBucket = providers[conv.provider];
    if (providerBucket) {
      providerBucket.conversationsCount += 1;
      providerBucket.messagesCount += conv.userMessages + conv.aiResponses;
      providerBucket.inputTokens += conv.inputTokens;
      providerBucket.outputTokens += conv.outputTokens;
      providerBucket.totalTokens += conv.totalTokens;
      providerBucket.estimatedCostEur += conv.totalCostEur;
    }

    // Распределяем расходы по временным периодам и дням на основе timestamp сообщений
    for (const msg of conv.messages) {
      const msgTs = msg.timestamp || conv.updatedAt;
      const msgCost = msg.estimatedCostEur || 0;

      if (msgTs >= startOfToday) {
        todayEur += msgCost;
      }
      if (msgTs >= startOf7DaysWindow) {
        thisWeekEur += msgCost;
      }
      if (msgTs >= startOf30DaysWindow) {
        thisMonthEur += msgCost;
      }

      const dayKey = toLocalDateKey(msgTs);
      const dayPoint = dailyMap.get(dayKey);
      if (dayPoint) {
        dayPoint.totalCostEur += msgCost;
        dayPoint.totalTokens += msg.tokenCount;
        if (conv.provider === 'ChatGPT') {
          dayPoint.chatGptCostEur += msgCost;
        } else if (conv.provider === 'Gemini') {
          dayPoint.geminiCostEur += msgCost;
        }
      }
    }
  }

  return {
    totalEstimatedCostEur,
    totalInputTokens,
    totalOutputTokens,
    totalTokens: totalInputTokens + totalOutputTokens,
    totalConversations: conversations.length,
    totalMessages,
    periods: {
      todayEur,
      thisWeekEur,
      thisMonthEur,
      allTimeEur: totalEstimatedCostEur,
    },
    providers,
    last7Days: Array.from(dailyMap.values()),
  };
}