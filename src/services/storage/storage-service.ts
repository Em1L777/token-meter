import { StoredConversation } from '../../types/conversation';
import { ModelPricing } from '../../types/pricing';
import { DEFAULT_MODELS } from '../pricing/pricing-config';

export const STORAGE_KEYS = {
  CONVERSATIONS: 'tokenmeter_conversations',
  PRICING_CONFIG: 'tokenmeter_pricing_config',
} as const;

export type ConversationsMap = Record<string, StoredConversation>;

export class StorageService {
  private getStorageArea(): chrome.storage.StorageArea {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      return chrome.storage.local;
    }
    throw new Error('chrome.storage.local недоступен в текущем окружении');
  }

  private getRaw<T>(key: string): Promise<T | undefined> {
    const area = this.getStorageArea();
    return new Promise((resolve, reject) => {
      area.get([key], (result) => {
        if (chrome.runtime?.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve(result[key] as T | undefined);
      });
    });
  }

  private setRaw(items: Record<string, unknown>): Promise<void> {
    const area = this.getStorageArea();
    return new Promise((resolve, reject) => {
      area.set(items, () => {
        if (chrome.runtime?.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  }

  /**
   * Возвращает список моделей и тарифов.
   * При первом запуске инициализирует хранилище стартовым списком DEFAULT_MODELS.
   */
  public async getPricingModels(): Promise<ModelPricing[]> {
    const stored = await this.getRaw<ModelPricing[]>(STORAGE_KEYS.PRICING_CONFIG);
    if (!stored || !Array.isArray(stored) || stored.length === 0) {
      await this.setRaw({ [STORAGE_KEYS.PRICING_CONFIG]: DEFAULT_MODELS });
      return [...DEFAULT_MODELS];
    }
    return stored;
  }

  /**
   * Сохраняет обновлённую конфигурацию моделей и тарифов.
   */
  public async savePricingModels(models: ModelPricing[]): Promise<void> {
    await this.setRaw({ [STORAGE_KEYS.PRICING_CONFIG]: models });
  }

  /**
   * Возвращает словарь всех сохранённых диалогов (ключ — conversationId).
   */
  public async getAllConversations(): Promise<ConversationsMap> {
    const stored = await this.getRaw<ConversationsMap>(STORAGE_KEYS.CONVERSATIONS);
    return stored && typeof stored === 'object' ? stored : {};
  }

  /**
   * Возвращает один диалог по его идентификатору или null, если он ещё не сохранён.
   */
  public async getConversation(
    conversationId: string
  ): Promise<StoredConversation | null> {
    const all = await this.getAllConversations();
    return all[conversationId] ?? null;
  }

  /**
   * Создаёт или обновляет запись диалога в хранилище, не затрагивая остальные чаты.
   */
  public async upsertConversation(
    conversation: StoredConversation
  ): Promise<void> {
    const all = await this.getAllConversations();
    all[conversation.conversationId] = conversation;
    await this.setRaw({ [STORAGE_KEYS.CONVERSATIONS]: all });
  }

  /**
   * Очищает историю диалогов (пригодится для кнопки сброса в Dashboard).
   */
  public async clearAllConversations(): Promise<void> {
    await this.setRaw({ [STORAGE_KEYS.CONVERSATIONS]: {} });
  }
}

export const storageService = new StorageService();