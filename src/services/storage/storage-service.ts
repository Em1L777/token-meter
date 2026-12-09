import { StoredConversation } from '../../types/conversation';
import { ModelPricing } from '../../types/pricing';
import {
  DEFAULT_COFFEE_PRICE_USD,
  MIN_COFFEE_PRICE_USD,
  normalizeCoffeePriceUsd,
} from '../../utils/equivalents';
import { DEFAULT_MODELS, getDefaultImageOutputPriceUsd } from '../pricing/pricing-config';

export const STORAGE_KEYS = {
  CONVERSATIONS: 'tokenmeter_conversations',
  PRICING_CONFIG: 'tokenmeter_pricing_config',
  COFFEE_PRICE_USD: 'tokenmeter_coffee_price_usd',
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
   * Возвращает список моделей и тарифов Gemini.
   * При первом запуске или наличии устаревших провайдеров безопасно мигрирует к DEFAULT_MODELS.
   */
  public async getPricingModels(): Promise<ModelPricing[]> {
    const stored = await this.getRaw<ModelPricing[]>(STORAGE_KEYS.PRICING_CONFIG);
    if (!stored || !Array.isArray(stored) || stored.length === 0) {
      await this.setRaw({ [STORAGE_KEYS.PRICING_CONFIG]: DEFAULT_MODELS });
      return [...DEFAULT_MODELS];
    }

    const geminiOnly = stored.filter((model) => model && model.provider === 'Gemini');
    if (geminiOnly.length === 0) {
      await this.setRaw({ [STORAGE_KEYS.PRICING_CONFIG]: DEFAULT_MODELS });
      return [...DEFAULT_MODELS];
    }

    const hydrated = geminiOnly.map((model) =>
      typeof model.imageOutputPriceUsd === 'number'
        ? model
        : {
            ...model,
            imageOutputPriceUsd: model.isConfigured
              ? getDefaultImageOutputPriceUsd(model.id)
              : 0,
          }
    );

    if (
      geminiOnly.length !== stored.length ||
      hydrated.some((m, i) => m !== geminiOnly[i])
    ) {
      await this.setRaw({ [STORAGE_KEYS.PRICING_CONFIG]: hydrated });
    }

    return hydrated;
  }

  /**
   * Сохраняет обновлённую конфигурацию моделей и тарифов.
   */
  public async savePricingModels(models: ModelPricing[]): Promise<void> {
    await this.setRaw({ [STORAGE_KEYS.PRICING_CONFIG]: models });
  }

  /**
   * Возвращает словарь сохранённых диалогов Gemini (ключ — conversationId).
   * Устаревшие записи других провайдеров безопасно игнорируются.
   */
  public async getAllConversations(): Promise<ConversationsMap> {
    const stored = await this.getRaw<Record<string, StoredConversation | undefined>>(
      STORAGE_KEYS.CONVERSATIONS
    );
    if (!stored || typeof stored !== 'object') {
      return {};
    }

    const sanitized: ConversationsMap = {};
    for (const [id, conv] of Object.entries(stored)) {
      if (conv && conv.provider === 'Gemini') {
        sanitized[id] = conv;
      }
    }
    return sanitized;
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

  /**
   * Returns the configured coffee reference price in USD (default $2.50, min $0.10).
   */
  public async getCoffeePriceUsd(): Promise<number> {
    const stored = await this.getRaw<number>(STORAGE_KEYS.COFFEE_PRICE_USD);
    if (typeof stored !== 'number' || !Number.isFinite(stored) || stored < MIN_COFFEE_PRICE_USD) {
      return DEFAULT_COFFEE_PRICE_USD;
    }
    return normalizeCoffeePriceUsd(stored);
  }

  /**
   * Persists the user's configured coffee reference price in USD.
   */
  public async saveCoffeePriceUsd(priceUsd: number): Promise<number> {
    const normalized = normalizeCoffeePriceUsd(priceUsd);
    await this.setRaw({ [STORAGE_KEYS.COFFEE_PRICE_USD]: normalized });
    return normalized;
  }
}

export const storageService = new StorageService();