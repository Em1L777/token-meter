const numberFormatter = new Intl.NumberFormat('en-US');

export function formatNumber(value: number): string {
  const safeValue = Number.isFinite(value) ? Math.round(value) : 0;
  return numberFormatter.format(safeValue);
}