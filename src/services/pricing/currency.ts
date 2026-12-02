/**
 * Базовый справочный курс конвертации USD -> EUR.
 * Может быть переопределён на уровне конкретной модели или в настройках пользователя.
 */
export const DEFAULT_USD_TO_EUR_RATE = 0.92;

/**
 * Конвертирует сумму из USD в EUR.
 */
export function convertUsdToEur(
  amountUsd: number,
  rate: number = DEFAULT_USD_TO_EUR_RATE
): number {
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
    return 0;
  }
  const safeRate = Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_USD_TO_EUR_RATE;
  return amountUsd * safeRate;
}

/**
 * Converts an amount from EUR to USD using the provided USD -> EUR rate.
 */
export function convertEurToUsd(
  amountEur: number,
  rate: number = DEFAULT_USD_TO_EUR_RATE
): number {
  if (!Number.isFinite(amountEur) || amountEur <= 0) {
    return 0;
  }
  const safeRate = Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_USD_TO_EUR_RATE;
  return amountEur / safeRate;
}