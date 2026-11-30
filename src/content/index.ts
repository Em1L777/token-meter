import { ProviderType, WidgetMetrics } from '../types/widget';
import { WidgetController } from './widget-mount';

function detectProvider(hostname: string): ProviderType | null {
  if (hostname.includes('chatgpt.com')) return 'ChatGPT';
  if (hostname.includes('gemini.google.com')) return 'Gemini';
  return null;
}

function init() {
  const provider = detectProvider(window.location.hostname);
  if (!provider) return;

  const mockMetrics: WidgetMetrics = {
    provider,
    selectedModelId: provider === 'ChatGPT' ? 'gpt-6' : 'gemini-4-hydrogen',
    availableModels: [
      {
        id: 'gpt-6',
        name: 'OpenAI GPT-6',
        provider: 'ChatGPT',
        isConfigured: false,
      },
      {
        id: 'gemini-4-hydrogen',
        name: 'Google Gemini 4 Hydrogen',
        provider: 'Gemini',
        isConfigured: false,
      },
    ],
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    userMessages: 0,
    aiResponses: 0,
    inputCostEur: 0,
    outputCostEur: 0,
    totalCostEur: 0,
  };

  const widget = new WidgetController(mockMetrics, (nextModelId) => {
    mockMetrics.selectedModelId = nextModelId;
    widget.update({ ...mockMetrics });
  });

  window.addEventListener('beforeunload', () => widget.destroy());
}

init();