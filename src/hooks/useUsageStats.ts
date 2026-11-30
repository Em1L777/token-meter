import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  STORAGE_KEYS,
  storageService,
} from '../services/storage/storage-service';
import { buildDashboardSummary } from '../services/usage/usage-aggregator';
import { StoredConversation } from '../types/conversation';
import { ModelPricing } from '../types/pricing';
import { DashboardSummary } from '../types/usage';

export function useUsageStats() {
  const [conversations, setConversations] = useState<StoredConversation[]>([]);
  const [models, setModels] = useState<ModelPricing[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    const [convMap, pricingModels] = await Promise.all([
      storageService.getAllConversations(),
      storageService.getPricingModels(),
    ]);

    const sortedConversations = Object.values(convMap).sort(
      (a, b) => b.updatedAt - a.updatedAt
    );

    setConversations(sortedConversations);
    setModels(pricingModels);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadData();

    const handleStorageChange = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string
    ) => {
      if (
        areaName === 'local' &&
        (changes[STORAGE_KEYS.CONVERSATIONS] ||
          changes[STORAGE_KEYS.PRICING_CONFIG])
      ) {
        loadData();
      }
    };

    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
      chrome.storage.onChanged.addListener(handleStorageChange);
    }

    return () => {
      if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
        chrome.storage.onChanged.removeListener(handleStorageChange);
      }
    };
  }, [loadData]);

  const summary: DashboardSummary = useMemo(
    () => buildDashboardSummary(conversations),
    [conversations]
  );

  const saveModels = useCallback(
    async (updatedModels: ModelPricing[]) => {
      await storageService.savePricingModels(updatedModels);
      setModels(updatedModels);
    },
    []
  );

  const clearHistory = useCallback(async () => {
    await storageService.clearAllConversations();
    setConversations([]);
  }, []);

  return {
    isLoading,
    conversations,
    models,
    summary,
    saveModels,
    clearHistory,
  };
}