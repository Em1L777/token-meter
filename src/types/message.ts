import { ProviderType } from './widget';

export type MessageRole = 'user' | 'assistant';

export interface ParsedMessage {
  /** Стабильный идентификатор сообщения из DOM или детерминированный ключ */
  id: string;
  role: MessageRole;
  /** Очищенный видимый текст сообщения */
  text: string;
  /** Количество прикреплённых файлов или изображений */
  attachmentCount: number;
  /** Number of AI-generated images inside an assistant turn (0 for user turns) */
  generatedImageCount?: number;
  /** Посчитанные токены (заполняется MessageService) */
  tokenCount?: number;
}

export type DomHealthStatus = 'ok' | 'degraded';

export interface ConversationSnapshot {
  conversationId: string;
  provider: ProviderType;
  title: string;
  messages: ParsedMessage[];
  isGenerating: boolean;
  domHealth: DomHealthStatus;
}