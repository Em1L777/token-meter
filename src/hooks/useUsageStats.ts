import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  STORAGE_KEYS,
  storageService,
} from '../services/storage/storage-service';
import { buildDashboardSummary } from '../services/usage/usage-aggregator';
import { StoredConversation } from '../types/conversation';
import { ModelPricing } from '../types/pricing';
import { DashboardSummary } from '../types/usage';

import { DEFAULT_COFFEE_PRICE_USD } from '../utils/equivalents';

export function useUsageStats() {
  const [conversations, setConversations] = useState<StoredConversation[]>([]);
  const [models, setModels] = useState<ModelPricing[]>([]);
  const [coffeePriceUsd, setCoffeePriceUsd] = useState<number>(DEFAULT_COFFEE_PRICE_USD);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    const [convMap, pricingModels, storedCoffeePrice] = await Promise.all([
      storageService.getAllConversations(),
      storageService.getPricingModels(),
      storageService.getCoffeePriceUsd(),
    ]);

    const sortedConversations = Object.values(convMap).sort(
      (a, b) => b.updatedAt - a.updatedAt
    );

    setConversations(sortedConversations);
    setModels(pricingModels);
    setCoffeePriceUsd(storedCoffeePrice);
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
          changes[STORAGE_KEYS.PRICING_CONFIG] ||
          changes[STORAGE_KEYS.COFFEE_PRICE_USD])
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

  const saveCoffeePriceUsd = useCallback(async (priceUsd: number) => {
    const saved = await storageService.saveCoffeePriceUsd(priceUsd);
    setCoffeePriceUsd(saved);
    return saved;
  }, []);

  const clearHistory = useCallback(async () => {
    await storageService.clearAllConversations();
    setConversations([]);
  }, []);

  return {
    isLoading,
    conversations,
    models,
    coffeePriceUsd,
    summary,
    saveModels,
    saveCoffeePriceUsd,
    clearHistory,
  };
}