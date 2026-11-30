export function formatCurrencyEur(amount: number): string {
  const safeAmount = Number.isFinite(amount) && amount >= 0 ? amount : 0;
  return `€${safeAmount.toFixed(4)}`;
}