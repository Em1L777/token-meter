import { beforeEach, describe, expect, it } from 'vitest';
import { ConversationSyncService } from '../src/services/conversation-sync';
import { StorageService } from '../src/services/storage/storage-service';
import { ConversationSnapshot } from '../src/types/message';

/**
 * Простая in-memory имитация chrome.storage.local для тестов.
 */
function installMockChromeStorage() {
  const store: Record<string, unknown> = {};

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

  it('инициализирует и сохраняет конфигурацию тарифов моделей', async () => {
    const initial = await storage.getPricingModels();
    expect(initial.map((m) => m.id)).toEqual(['gpt-6', 'gemini-4-hydrogen']);

    const updated = initial.map((m) =>
      m.id === 'gpt-6'
        ? { ...m, inputPricePer1MUsd: 2.0, outputPricePer1MUsd: 10.0, isConfigured: true }
        : m
    );
    await storage.savePricingModels(updated);

    const reloaded = await storage.getPricingModels();
    const gpt6 = reloaded.find((m) => m.id === 'gpt-6');
    expect(gpt6?.isConfigured).toBe(true);
    expect(gpt6?.inputPricePer1MUsd).toBe(2.0);
  });

  it('сохраняет несколько диалогов раздельно и не теряет данные при переключении', async () => {
    // Настроим тарифы для наглядного расчёта стоимости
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
      conversationId: 'chatgpt:chat-1',
      provider: 'ChatGPT',
      title: 'Первый чат',
      isGenerating: false,
      domHealth: 'ok',
      messages: [
        { id: 'm1', role: 'user', text: 'Привет, ChatGPT!', attachmentCount: 0 },
        { id: 'm2', role: 'assistant', text: 'Привет! Чем помочь?', attachmentCount: 0 },
      ],
    };

    const chat2: ConversationSnapshot = {
      conversationId: 'gemini:chat-2',
      provider: 'Gemini',
      title: 'Чат в Gemini',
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
    expect(all['chatgpt:chat-1'].title).toBe('Первый чат');
    expect(all['chatgpt:chat-1'].totalCostEur).toBeGreaterThan(0);
    expect(all['gemini:chat-2'].title).toBe('Чат в Gemini');
    expect(all['gemini:chat-2'].userMessages).toBe(1);
  });

  it('сохраняет исходный timestamp неизменённых сообщений при повторном открытии чата', async () => {
    const snapshotInitial: ConversationSnapshot = {
      conversationId: 'chatgpt:persist-test',
      provider: 'ChatGPT',
      title: 'Тест перезагрузки',
      isGenerating: false,
      domHealth: 'ok',
      messages: [
        { id: 'u1', role: 'user', text: 'Первый вопрос', attachmentCount: 0 },
      ],
    };

    await syncService.syncSnapshot(snapshotInitial, { now: 10_000 });

    // Имитируем перезагрузку страницы спустя 50 секунд и добавление нового ответа
    const snapshotReloaded: ConversationSnapshot = {
      ...snapshotInitial,
      messages: [
        { id: 'u1', role: 'user', text: 'Первый вопрос', attachmentCount: 0 },
        { id: 'a1', role: 'assistant', text: 'Ответ модели', attachmentCount: 0 },
      ],
    };

    await syncService.syncSnapshot(snapshotReloaded, { now: 60_000 });

    const saved = await storage.getConversation('chatgpt:persist-test');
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
  it('накапливает сообщения при виртуальном скролле ChatGPT, не теряя выгруженные из DOM ходы', async () => {
    // Сначала в окне браузера видны только нижние сообщения (m3, m4)
    await syncService.syncSnapshot(
      {
        conversationId: 'chatgpt:virtual-scroll',
        provider: 'ChatGPT',
        title: 'Длинный диалог',
        isGenerating: false,
        domHealth: 'ok',
        messages: [
          { id: 'm3', role: 'user', text: 'Второй вопрос внизу', attachmentCount: 0 },
          { id: 'm4', role: 'assistant', text: 'Второй ответ внизу', attachmentCount: 0 },
        ],
      },
      { now: 1000 }
    );

    // Пользователь пролистал вверх: m3 и m4 выгрузились из DOM, появились m1 и m2
    const metricsAfterScroll = await syncService.syncSnapshot(
      {
        conversationId: 'chatgpt:virtual-scroll',
        provider: 'ChatGPT',
        title: 'Длинный диалог',
        isGenerating: false,
        domHealth: 'ok',
        messages: [
          { id: 'm1', role: 'user', text: 'Первый вопрос вверху', attachmentCount: 0 },
          { id: 'm2', role: 'assistant', text: 'Первый ответ вверху', attachmentCount: 0 },
        ],
      },
      { now: 2000 }
    );

    expect(metricsAfterScroll.userMessages).toBe(2);
    expect(metricsAfterScroll.aiResponses).toBe(2);

    const saved = await storage.getConversation('chatgpt:virtual-scroll');
    expect(saved?.messages.map((m) => m.id)).toEqual(['m3', 'm4', 'm1', 'm2']);
  });
});