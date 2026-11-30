import { StoredConversation, StoredMessage } from '../types/conversation';
import { ConversationSnapshot } from '../types/message';
import { WidgetMetrics } from '../types/widget';
import { evaluateConversation } from './messages/message-service';
import {
  getModelsByProvider,
  resolveModelPricing,
} from './pricing/pricing-config';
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
   * Синхронизирует актуальный снимок диалога с хранилищем и возвращает метрики для виджета.
   * Для виртуализированных списков (ChatGPT) сохраняет ранее просмотренные сообщения,
   * которые временно выгружены из DOM при прокрутке.
   */
  public async syncSnapshot(
    snapshot: ConversationSnapshot,
    options: SyncOptions = {}
  ): Promise<WidgetMetrics> {
    const now = options.now ?? Date.now();
    const allModels = await this.storage.getPricingModels();
    const providerModels = getModelsByProvider(allModels, snapshot.provider);

    const existing = await this.storage.getConversation(snapshot.conversationId);

    const desiredModelId =
      options.overrideModelId ??
      existing?.selectedModelId ??
      providerModels[0]?.id ??
      allModels[0].id;

    const selectedPricing = resolveModelPricing(
      providerModels,
      desiredModelId,
      snapshot.provider
    );

    const evaluated = evaluateConversation(
      snapshot,
      selectedPricing,
      providerModels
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
        const msgCost = calculateTokenCost({
          inputTokens: msg.role === 'user' ? tokenCount : 0,
          outputTokens: msg.role === 'assistant' ? tokenCount : 0,
          pricing: selectedPricing,
        });

        const prev = previousMessagesMap.get(msg.id);
        const timestamp =
          prev && prev.tokenCount === tokenCount ? prev.timestamp : now;

        return {
          id: msg.id,
          role: msg.role,
          tokenCount,
          estimatedCostEur: msgCost.totalCostEur,
          timestamp,
        };
      }
    );

    // Объединяем ранее сохранённые сообщения и текущие видимые в DOM
    const mergedMessages = this.mergeMessages(
      existing?.messages ?? [],
      currentVisibleMessages,
      snapshot.provider === 'ChatGPT'
    );

    // Пересчитываем итоги диалога по всему объединённому списку сообщений
    let totalInputTokens = 0;
    let totalOutputTokens = 0;
    let totalUserMessages = 0;
    let totalAiResponses = 0;

    const recalculatedMessages: StoredMessage[] = mergedMessages.map((msg) => {
      const msgCost = calculateTokenCost({
        inputTokens: msg.role === 'user' ? msg.tokenCount : 0,
        outputTokens: msg.role === 'assistant' ? msg.tokenCount : 0,
        pricing: selectedPricing,
      });

      if (msg.role === 'user') {
        totalInputTokens += msg.tokenCount;
        totalUserMessages += 1;
      } else {
        totalOutputTokens += msg.tokenCount;
        totalAiResponses += 1;
      }

      return {
        ...msg,
        estimatedCostEur: msgCost.totalCostEur,
      };
    });

    const totalCost = calculateTokenCost({
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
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
      inputCostEur: conversationRecord.inputCostEur,
      outputCostEur: conversationRecord.outputCostEur,
      totalCostEur: conversationRecord.totalCostEur,
    };
  }

private mergeMessages(
    previous: StoredMessage[],
    current: StoredMessage[],
    preserveUnmounted: boolean
  ): StoredMessage[] {
    if (!preserveUnmounted || previous.length === 0) {
      return current;
    }

    const usesTurnKeys = current.some(
      (m) => m.id.endsWith(':user') || m.id.endsWith(':assistant')
    );

    const cleanedPrevious = usesTurnKeys
      ? previous.filter(
          (m) => m.id.endsWith(':user') || m.id.endsWith(':assistant')
        )
      : previous;

    const mergedMap = new Map<string, StoredMessage>();
    for (const msg of cleanedPrevious) {
      mergedMap.set(msg.id, msg);
    }
    for (const msg of current) {
      mergedMap.set(msg.id, msg);
    }

    return Array.from(mergedMap.values());
  }
}

export const conversationSyncService = new ConversationSyncService();