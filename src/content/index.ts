import { ChatGPTAdapter } from '../adapters/chatgpt-adapter';
import { GeminiAdapter } from '../adapters/gemini-adapter';
import { SiteAdapter } from '../adapters/types';
import { conversationSyncService } from '../services/conversation-sync';
import { evaluateConversation } from '../services/messages/message-service';
import {
  DEFAULT_MODELS,
  getModelsByProvider,
  resolveModelPricing,
} from '../services/pricing/pricing-config';
import { STORAGE_KEYS } from '../services/storage/storage-service';
import { ConversationObserver } from './observer';
import { WidgetController } from './widget-mount';

const ADAPTERS: SiteAdapter[] = [
  new ChatGPTAdapter(),
  new GeminiAdapter(),
];

function init() {
  const adapter = ADAPTERS.find((item) =>
    item.canHandle(window.location.hostname)
  );
  if (!adapter) return;

  const fallbackModels = getModelsByProvider(DEFAULT_MODELS, adapter.provider);
  const initialSnapshot = adapter.parseConversation(
    document,
    new URL(window.location.href)
  );

  const initialEvaluated = evaluateConversation(
    initialSnapshot,
    resolveModelPricing(fallbackModels, fallbackModels[0]?.id ?? '', adapter.provider),
    fallbackModels
  );

  let activeConversationId = initialSnapshot.conversationId;
  let overrideModelId: string | null = null;

  const widget = new WidgetController(initialEvaluated.metrics, (nextModelId) => {
    overrideModelId = nextModelId;
    observer.forceEvaluate();
  });

  const observer = new ConversationObserver({
    adapter,
    debounceMs: 550,
    onSnapshotReady: async (snapshot) => {
      // При переходе в другой диалог сбрасываем ручной выбор от предыдущего чата
      if (snapshot.conversationId !== activeConversationId) {
        activeConversationId = snapshot.conversationId;
        overrideModelId = null;
      }

      try {
        const metrics = await conversationSyncService.syncSnapshot(snapshot, {
          overrideModelId,
        });
        widget.update(metrics);
      } catch (error) {
        console.error('[TokenMeter] Failed to sync conversation:', error);
      }
    },
  });

  observer.start();

  // Если пользователь обновил тарифы в Dashboard — сразу пересчитываем активный чат
  const handleStorageChange = (
    changes: Record<string, chrome.storage.StorageChange>,
    areaName: string
  ) => {
    if (areaName === 'local' && changes[STORAGE_KEYS.PRICING_CONFIG]) {
      observer.forceEvaluate();
    }
  };

  if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener(handleStorageChange);
  }

  window.addEventListener('beforeunload', () => {
    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
      chrome.storage.onChanged.removeListener(handleStorageChange);
    }
    observer.stop();
    widget.destroy();
  });
}

init();