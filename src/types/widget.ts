export type ProviderType = 'ChatGPT' | 'Gemini';

export interface ModelOption {
  id: string;
  name: string;
  provider: ProviderType;
  isConfigured: boolean;
}

export interface WidgetMetrics {
  provider: ProviderType;
  selectedModelId: string;
  availableModels: ModelOption[];
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  userMessages: number;
  aiResponses: number;
  inputCostEur: number;
  outputCostEur: number;
  totalCostEur: number;
  domWarning?: string | null;
}

export interface WidgetPosition {
  x: number;
  y: number;
}

export interface WidgetUIState {
  isExpanded: boolean;
  position: WidgetPosition | null;
}