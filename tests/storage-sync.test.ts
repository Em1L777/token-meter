import { beforeEach, describe, expect, it } from 'vitest';
import { ConversationSyncService } from '../src/services/conversation-sync';
import { STORAGE_KEYS, StorageService } from '../src/services/storage/storage-service';
import { ConversationSnapshot } from '../src/types/message';

/**
 * Простая in-memory имитация chrome.storage.local для тестов.
 */
function installMockChromeStorage(initialData: Record<string, unknown> = {}) {
  const store: Record<string, unknown> = structuredClone(initialData);

  const mockChrome = {
    runtime: { lastError: undefined },
    storage: {
      local: {
        get: (keys: string[], callback: (result: Record<string, unknown>) => void) => {
          const result: Record<string, unknown> = {};
          for (const key of keys) {
            if (key in store) {
              result[key] = structuredClone(store[key]);
            }
          }
          callback(result);
        },
        set: (items: Record<string, unknown>, callback?: () => void) => {
          for (const [key, value] of Object.entries(items)) {
            store[key] = structuredClone(value);
          }
          callback?.();
        },
      },
    },
  };

  Object.assign(globalThis, { chrome: mockChrome });
}

describe('Stage 7: StorageService & ConversationSyncService', () => {
  let storage: StorageService;
  let syncService: ConversationSyncService;

  beforeEach(() => {
    installMockChromeStorage();
    storage = new StorageService();
    syncService = new ConversationSyncService(storage);
  });

  it('инициализирует и сохраняет конфигурацию тарифов моделей Gemini', async () => {
    const initial = await storage.getPricingModels();
    expect(initial.map((m) => m.id)).toContain('gemini-2.5-flash');
    expect(initial.every((m) => m.provider === 'Gemini')).toBe(true);

    const updated = initial.map((m) =>
      m.id === 'gemini-2.5-flash'
        ? { ...m, inputPricePer1MUsd: 2.0, outputPricePer1MUsd: 10.0, isConfigured: true }
        : m
    );
    await storage.savePricingModels(updated);

    const reloaded = await storage.getPricingModels();
    const flash = reloaded.find((m) => m.id === 'gemini-2.5-flash');
    expect(flash?.isConfigured).toBe(true);
    expect(flash?.inputPricePer1MUsd).toBe(2.0);
  });

  it('сохраняет несколько диалогов Gemini раздельно и не теряет данные при переключении', async () => {
    const models = await storage.getPricingModels();
    await storage.savePricingModels(
      models.map((m) => ({
        ...m,
        inputPricePer1MUsd: 1.0,
        outputPricePer1MUsd: 4.0,
        usdToEurRate: 0.9,
        isConfigured: true,
      }))
    );

    const chat1: ConversationSnapshot = {
      conversationId: 'gemini:chat-1',
      provider: 'Gemini',
      title: 'Первый чат',
      isGenerating: false,
      domHealth: 'ok',
      messages: [
        { id: 'm1', role: 'user', text: 'Привет, Gemini!', attachmentCount: 0 },
        { id: 'm2', role: 'assistant', text: 'Привет! Чем помочь?', attachmentCount: 0 },
      ],
    };

    const chat2: ConversationSnapshot = {
      conversationId: 'gemini:chat-2',
      provider: 'Gemini',
      title: 'Второй чат в Gemini',
      isGenerating: false,
      domHealth: 'ok',
      messages: [
        { id: 'g1', role: 'user', text: 'Объясни Shadow DOM', attachmentCount: 0 },
      ],
    };

    await syncService.syncSnapshot(chat1, { now: 1_000_000 });
    await syncService.syncSnapshot(chat2, { now: 2_000_000 });

    const all = await storage.getAllConversations();
    expect(Object.keys(all)).toHaveLength(2);
    expect(all['gemini:chat-1'].title).toBe('Первый чат');
    expect(all['gemini:chat-1'].totalCostEur).toBeGreaterThan(0);
    expect(all['gemini:chat-2'].title).toBe('Второй чат в Gemini');
    expect(all['gemini:chat-2'].userMessages).toBe(1);
  });

  it('сохраняет исходный timestamp неизменённых сообщений при повторном открытии чата', async () => {
    const snapshotInitial: ConversationSnapshot = {
      conversationId: 'gemini:persist-test',
      provider: 'Gemini',
      title: 'Тест перезагрузки',
      isGenerating: false,
      domHealth: 'ok',
      messages: [
        { id: 'u1', role: 'user', text: 'Первый вопрос', attachmentCount: 0 },
      ],
    };

    await syncService.syncSnapshot(snapshotInitial, { now: 10_000 });

    const snapshotReloaded: ConversationSnapshot = {
      ...snapshotInitial,
      messages: [
        { id: 'u1', role: 'user', text: 'Первый вопрос', attachmentCount: 0 },
        { id: 'a1', role: 'assistant', text: 'Ответ модели', attachmentCount: 0 },
      ],
    };

    await syncService.syncSnapshot(snapshotReloaded, { now: 60_000 });

    const saved = await storage.getConversation('gemini:persist-test');
    expect(saved?.messages).toHaveLength(2);
    expect(saved?.messages[0].timestamp).toBe(10_000);
    expect(saved?.messages[1].timestamp).toBe(60_000);
    expect(saved?.createdAt).toBe(10_000);
    expect(saved?.updatedAt).toBe(60_000);
  });

  it('не записывает пустой новый чат (:new-chat) в хранилище до появления сообщений', async () => {
    const emptyChat: ConversationSnapshot = {
      conversationId: 'gemini:new-chat',
      provider: 'Gemini',
      title: 'Новый диалог Gemini',
      isGenerating: false,
      domHealth: 'ok',
      messages: [],
    };

    const metrics = await syncService.syncSnapshot(emptyChat);
    expect(metrics.totalTokens).toBe(0);

    const all = await storage.getAllConversations();
    expect(Object.keys(all)).toHaveLength(0);
  });

  it('безопасно мигрирует модели и игнорирует устаревшие записи в chrome.storage', async () => {
    installMockChromeStorage({
      [STORAGE_KEYS.PRICING_CONFIG]: [
        { id: 'legacy-model', provider: 'LegacyProvider', modelName: 'Legacy' },
        {
          id: 'gemini-2.5-flash',
          provider: 'Gemini',
          modelName: 'Gemini 2.5 Flash',
          inputPricePer1MUsd: 0.15,
          outputPricePer1MUsd: 0.6,
          usdToEurRate: 0.92,
          lastUpdated: '2026-11-30',
          isConfigured: true,
        },
      ],
      [STORAGE_KEYS.CONVERSATIONS]: {
        'legacy:1': {
          conversationId: 'legacy:1',
          provider: 'LegacyProvider',
          title: 'Legacy chat',
          totalCostEur: 99,
        },
        'gemini:ok': {
          conversationId: 'gemini:ok',
          provider: 'Gemini',
          title: 'Актуальный Gemini чат',
          selectedModelId: 'gemini-2.5-flash',
          messages: [],
          inputTokens: 10,
          outputTokens: 20,
          totalTokens: 30,
          userMessages: 1,
          aiResponses: 1,
          inputCostEur: 0,
          outputCostEur: 0,
          totalCostEur: 0,
          createdAt: 1000,
          updatedAt: 1000,
        },
      },
    });

    const migratedStorage = new StorageService();
    const models = await migratedStorage.getPricingModels();
    expect(models).toHaveLength(1);
    expect(models[0].provider).toBe('Gemini');

    const conversations = await migratedStorage.getAllConversations();
    expect(Object.keys(conversations)).toEqual(['gemini:ok']);
  });
});
