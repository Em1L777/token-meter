import { ChatGPTAdapter } from '../adapters/chatgpt-adapter';
import { GeminiAdapter } from '../adapters/gemini-adapter';
import { SiteAdapter } from '../adapters/types';
import { evaluateConversation } from '../services/messages/message-service';
import {
  DEFAULT_MODELS,
  getModelsByProvider,
  resolveModelPricing,
} from '../services/pricing/pricing-config';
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

  const providerModels = getModelsByProvider(DEFAULT_MODELS, adapter.provider);
  let selectedModelId = providerModels[0]?.id ?? DEFAULT_MODELS[0].id;

  const initialSnapshot = adapter.parseConversation(
    document,
    new URL(window.location.href)
  );

  const initialPricing = resolveModelPricing(
    providerModels,
    selectedModelId,
    adapter.provider
  );

  const initialEvaluated = evaluateConversation(
    initialSnapshot,
    initialPricing,
    providerModels
  );

  const widget = new WidgetController(initialEvaluated.metrics, (nextModelId) => {
    selectedModelId = nextModelId;
    observer.forceEvaluate();
  });

  const observer = new ConversationObserver({
    adapter,
    debounceMs: 550,
    onSnapshotReady: (snapshot) => {
      const pricing = resolveModelPricing(
        providerModels,
        selectedModelId,
        adapter.provider
      );
      const evaluated = evaluateConversation(snapshot, pricing, providerModels);
      widget.update(evaluated.metrics);
    },
  });

  observer.start();

  window.addEventListener('beforeunload', () => {
    observer.stop();
    widget.destroy();
  });
}

init();