import { StoredConversation } from '../../types/conversation';
import { DailySpendPoint, DashboardSummary } from '../../types/usage';

const DAY_MS = 24 * 60 * 60 * 1000;

function toLocalDateKey(timestamp: number): string {
  const d = new Date(timestamp);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatShortDateLabel(timestamp: number): string {
  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(timestamp));
}

function getStartOfLocalDay(timestamp: number): number {
  const d = new Date(timestamp);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Агрегирует список сохранённых диалогов Gemini в сводку для Dashboard.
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
  let totalConversations = 0;
  let totalGeneratedImages = 0;

  let todayEur = 0;
  let thisWeekEur = 0;
  let thisMonthEur = 0;

  // Инициализируем 7 дней (от 6 дней назад до сегодня включительно)
  const dailyMap = new Map<string, DailySpendPoint>();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const dayTs = startOfToday - offset * DAY_MS;
    const key = toLocalDateKey(dayTs);
    dailyMap.set(key, {
      dateKey: key,
      label: formatShortDateLabel(dayTs),
      totalCostEur: 0,
      totalTokens: 0,
    });
  }

  for (const conv of conversations) {
    // Игнорируем возможные устаревшие записи других провайдеров
    if (!conv || conv.provider !== 'Gemini') {
      continue;
    }

    totalConversations += 1;
    totalEstimatedCostEur += conv.totalCostEur;
    totalInputTokens += conv.inputTokens;
    totalOutputTokens += conv.outputTokens;
    totalMessages += conv.userMessages + conv.aiResponses;

    const convImagesFromMessages = (conv.messages ?? []).reduce(
      (sum, msg) => sum + (msg.generatedImageCount ?? 0),
      0
    );
    totalGeneratedImages +=
      typeof conv.totalGeneratedImages === 'number' &&
      Number.isFinite(conv.totalGeneratedImages)
        ? conv.totalGeneratedImages
        : convImagesFromMessages;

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
      }
    }
  }

  return {
    totalEstimatedCostEur,
    totalInputTokens,
    totalOutputTokens,
    totalTokens: totalInputTokens + totalOutputTokens,
    totalConversations,
    totalMessages,
    totalGeneratedImages,
    periods: {
      todayEur,
      thisWeekEur,
      thisMonthEur,
      allTimeEur: totalEstimatedCostEur,
    },
    last7Days: Array.from(dailyMap.values()),
  };
}
