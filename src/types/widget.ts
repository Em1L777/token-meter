export type ProviderType = 'Gemini';

export interface ModelOption {
  id: string;
  name: string;
  provider: ProviderType;
  isConfigured: boolean;
  inputPricePer1MUsd: number;
  outputPricePer1MUsd: number;
  imageOutputPriceUsd?: number;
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
  generatedImageCount?: number;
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