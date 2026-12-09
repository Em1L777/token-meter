import { MessageRole } from './message';
import { ProviderType } from './widget';

export interface StoredMessage {
  id: string;
  role: MessageRole;
  tokenCount: number;
  generatedImageCount?: number;
  estimatedCostEur: number;
  timestamp: number;
}

export interface StoredConversation {
  conversationId: string;
  provider: ProviderType;
  title: string;
  selectedModelId: string;
  messages: StoredMessage[];
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  userMessages: number;
  aiResponses: number;
  totalGeneratedImages?: number;
  inputCostEur: number;
  outputCostEur: number;
  totalCostEur: number;
  createdAt: number;
  updatedAt: number;
}