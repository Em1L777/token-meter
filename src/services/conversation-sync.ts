import { StoredConversation, StoredMessage } from '../types/conversation';
import { ConversationSnapshot } from '../types/message';
import { WidgetMetrics } from '../types/widget';
import { evaluateConversation } from './messages/message-service';
import { resolveModelPricing } from './pricing/pricing-config';
import { calculateTokenCost } from './pricing/pricing-engine';
import { StorageService, storageService } from './storage/storage-service';

export interface SyncOptions {
  /** Явно выбранная пользователем модель в текущем сеансе (если менялась вручную) */
  overrideModelId?: string | null;
  /** Текущее время (удобно переопределять в тестах) */
  now?: number;
}

export class ConversationSyncService {
  private storage: StorageService;

  constructor(storage: StorageService = storageService) {
    this.storage = storage;
  }

  /**
   * Синхронизирует актуальный снимок диалога Gemini с хранилищем и возвращает метрики для виджета.
   */
  public async syncSnapshot(
    snapshot: ConversationSnapshot,
    options: SyncOptions = {}
  ): Promise<WidgetMetrics> {
    const now = options.now ?? Date.now();
    const geminiModels = await this.storage.getPricingModels();

    const existing = await this.storage.getConversation(snapshot.conversationId);

    const desiredModelId =
      options.overrideModelId ??
      existing?.selectedModelId ??
      geminiModels[0]?.id ??
      '';

    const selectedPricing = resolveModelPricing(
      geminiModels,
      desiredModelId,
      'Gemini'
    );

    const evaluated = evaluateConversation(
      snapshot,
      selectedPricing,
      geminiModels
    );

    const isEmptyNewChat =
      snapshot.conversationId.endsWith(':new-chat') &&
      snapshot.messages.length === 0;

    if (isEmptyNewChat) {
      return evaluated.metrics;
    }

    if (snapshot.domHealth === 'degraded' && snapshot.messages.length === 0 && existing) {
      return {
        ...evaluated.metrics,
        inputTokens: existing.inputTokens,
        outputTokens: existing.outputTokens,
        totalTokens: existing.totalTokens,
        userMessages: existing.userMessages,
        aiResponses: existing.aiResponses,
        generatedImageCount: existing.totalGeneratedImages ?? 0,
        inputCostEur: existing.inputCostEur,
        outputCostEur: existing.outputCostEur,
        totalCostEur: existing.totalCostEur,
      };
    }

    const previousMessagesMap = new Map<string, StoredMessage>(
      (existing?.messages ?? []).map((m) => [m.id, m])
    );

    const currentVisibleMessages: StoredMessage[] = evaluated.enrichedMessages.map(
      (msg) => {
        const tokenCount = msg.tokenCount ?? 0;
        const generatedImageCount =
          msg.role === 'assistant' ? Math.max(0, msg.generatedImageCount ?? 0) : 0;
        const msgCost = calculateTokenCost({
          inputTokens: msg.role === 'user' ? tokenCount : 0,
          outputTokens: msg.role === 'assistant' ? tokenCount : 0,
          generatedImageCount,
          pricing: selectedPricing,
        });

        const prev = previousMessagesMap.get(msg.id);
        const timestamp =
          prev &&
          prev.tokenCount === tokenCount &&
          (prev.generatedImageCount ?? 0) === generatedImageCount
            ? prev.timestamp
            : now;

        return {
          id: msg.id,
          role: msg.role,
          tokenCount,
          ...(generatedImageCount > 0 ? { generatedImageCount } : {}),
          estimatedCostEur: msgCost.totalCostEur,
          timestamp,
        };
      }
    );

    // Пересчитываем итоги диалога по списку сообщений
    let totalInputTokens = 0;
    let totalOutputTokens = 0;
    let totalUserMessages = 0;
    let totalAiResponses = 0;
    let totalGeneratedImages = 0;

    const recalculatedMessages: StoredMessage[] = currentVisibleMessages.map((msg) => {
      const msgImages = msg.role === 'assistant' ? (msg.generatedImageCount ?? 0) : 0;
      const msgCost = calculateTokenCost({
        inputTokens: msg.role === 'user' ? msg.tokenCount : 0,
        outputTokens: msg.role === 'assistant' ? msg.tokenCount : 0,
        generatedImageCount: msgImages,
        pricing: selectedPricing,
      });

      if (msg.role === 'user') {
        totalInputTokens += msg.tokenCount;
        totalUserMessages += 1;
      } else {
        totalOutputTokens += msg.tokenCount;
        totalAiResponses += 1;
        totalGeneratedImages += msgImages;
      }

      return {
        ...msg,
        estimatedCostEur: msgCost.totalCostEur,
      };
    });

    const totalCost = calculateTokenCost({
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
      generatedImageCount: totalGeneratedImages,
      pricing: selectedPricing,
    });

    const resolvedTitle =
      snapshot.title && !snapshot.title.startsWith('Новый диалог')
        ? snapshot.title
        : existing?.title ?? snapshot.title;

    const conversationRecord: StoredConversation = {
      conversationId: snapshot.conversationId,
      provider: snapshot.provider,
      title: resolvedTitle,
      selectedModelId: selectedPricing.id,
      messages: recalculatedMessages,
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
      totalTokens: totalInputTokens + totalOutputTokens,
      userMessages: totalUserMessages,
      aiResponses: totalAiResponses,
      totalGeneratedImages,
      inputCostEur: totalCost.inputCostEur,
      outputCostEur: totalCost.outputCostEur,
      totalCostEur: totalCost.totalCostEur,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    await this.storage.upsertConversation(conversationRecord);

    return {
      ...evaluated.metrics,
      inputTokens: conversationRecord.inputTokens,
      outputTokens: conversationRecord.outputTokens,
      totalTokens: conversationRecord.totalTokens,
      userMessages: conversationRecord.userMessages,
      aiResponses: conversationRecord.aiResponses,
      generatedImageCount: totalGeneratedImages,
      inputCostEur: conversationRecord.inputCostEur,
      outputCostEur: conversationRecord.outputCostEur,
      totalCostEur: conversationRecord.totalCostEur,
    };
  }
}

export const conversationSyncService = new ConversationSyncService();