import { ConversationSnapshot } from '../types/message';
import { ProviderType } from '../types/widget';

export interface SiteAdapter {
  readonly provider: ProviderType;
  /** Проверяет, подходит ли адаптер для текущего hostname */
  canHandle(hostname: string): boolean;
  /** Извлекает ID текущего диалога из URL */
  getConversationId(url: URL): string;
  /** Определяет, печатает ли модель ответ прямо сейчас */
  isGenerating(root: ParentNode): boolean;
  /** Снимает полный нормализованный слепок открытого диалога */
  parseConversation(root: ParentNode, url: URL): ConversationSnapshot;
}