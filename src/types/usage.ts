import { ProviderType } from './widget';

export interface PeriodUsageStats {
  todayEur: number;
  thisWeekEur: number;
  thisMonthEur: number;
  allTimeEur: number;
}

export interface ProviderBreakdownItem {
  provider: ProviderType;
  conversationsCount: number;
  messagesCount: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostEur: number;
}

export interface DailySpendPoint {
  /** Ключ дня в локальном формате YYYY-MM-DD */
  dateKey: string;
  /** Короткая подпись для оси X (например, "30 ноя") */
  label: string;
  totalCostEur: number;
  chatGptCostEur: number;
  geminiCostEur: number;
  totalTokens: number;
}

export interface DashboardSummary {
  totalEstimatedCostEur: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalTokens: number;
  totalConversations: number;
  totalMessages: number;
  periods: PeriodUsageStats;
  providers: Record<ProviderType, ProviderBreakdownItem>;
  last7Days: DailySpendPoint[];
}