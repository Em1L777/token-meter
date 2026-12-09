import { ConversationSnapshot, ParsedMessage } from '../../types/message';
import { ModelPricing } from '../../types/pricing';
import { WidgetMetrics } from '../../types/widget';
import { calculateTokenCost } from '../pricing/pricing-engine';
import { countMessageTokens } from '../tokenizer/token-counter';

export interface EvaluatedConversation {
  snapshot: ConversationSnapshot;
  enrichedMessages: ParsedMessage[];
  metrics: WidgetMetrics;
}

export function evaluateConversation(
  snapshot: ConversationSnapshot,
  selectedPricing: ModelPricing,
  availableModels: ModelPricing[]
): EvaluatedConversation {
  let inputTokens = 0;
  let outputTokens = 0;
  let userMessages = 0;
  let aiResponses = 0;
  let generatedImageCount = 0;

  const enrichedMessages: ParsedMessage[] = snapshot.messages.map((msg) => {
    const msgGeneratedImages =
      msg.role === 'assistant' ? Math.max(0, msg.generatedImageCount ?? 0) : 0;

    const { totalTokens } = countMessageTokens({
      text: msg.text,
      attachmentCount: msg.attachmentCount,
      generatedImageCount: msgGeneratedImages,
    });

    if (msg.role === 'user') {
      inputTokens += totalTokens;
      userMessages += 1;
    } else {
      outputTokens += totalTokens;
      aiResponses += 1;
      generatedImageCount += msgGeneratedImages;
    }

    return {
      ...msg,
      tokenCount: totalTokens,
    };
  });

  const cost = calculateTokenCost({
    inputTokens,
    outputTokens,
    generatedImageCount,
    pricing: selectedPricing,
  });

  let domWarning: string | null = null;
  if (snapshot.domHealth === 'degraded') {
    domWarning = 'Could not detect messages — the Gemini DOM structure may have changed.';
  } else if (!selectedPricing.isConfigured) {
    domWarning = `Pricing for ${selectedPricing.modelName} is not configured (€0.00).`;
  }

  const metrics: WidgetMetrics = {
    provider: snapshot.provider,
    selectedModelId: selectedPricing.id,
    availableModels: availableModels.map((m) => ({
      id: m.id,
      name: m.modelName,
      provider: m.provider,
      isConfigured: m.isConfigured,
      inputPricePer1MUsd: m.inputPricePer1MUsd,
      outputPricePer1MUsd: m.outputPricePer1MUsd,
      imageOutputPriceUsd: m.imageOutputPriceUsd,
    })),
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    userMessages,
    aiResponses,
    generatedImageCount,
    inputCostEur: cost.inputCostEur,
    outputCostEur: cost.outputCostEur,
    totalCostEur: cost.totalCostEur,
    domWarning,
  };

  return {
    snapshot,
    enrichedMessages,
    metrics,
  };
}