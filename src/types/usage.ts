export interface PeriodUsageStats {
  todayEur: number;
  thisWeekEur: number;
  thisMonthEur: number;
  allTimeEur: number;
}

export interface DailySpendPoint {
  /** Ключ дня в локальном формате YYYY-MM-DD */
  dateKey: string;
  /** Короткая подпись для оси X (например, "30 ноя") */
  label: string;
  totalCostEur: number;
  totalTokens: number;
}

export interface DashboardSummary {
  totalEstimatedCostEur: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalTokens: number;
  totalConversations: number;
  totalMessages: number;
  totalGeneratedImages: number;
  periods: PeriodUsageStats;
  last7Days: DailySpendPoint[];
}