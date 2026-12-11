export const DEFAULT_CURRENCY = 'INR';

/**
 * Format a numeric amount in Indian Rupees (INR) using Indian number grouping
 * (e.g. ₹1,000, ₹10,000, ₹1,00,000, ₹10,00,000).
 */
export function formatINR(amount) {
  const num = Number(amount || 0);
  if (!Number.isFinite(num)) return '₹0';
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  const hasDecimals = Math.abs(abs % 1) > 0.001;
  return (
    sign +
    '₹' +
    abs.toLocaleString('en-IN', {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: 2,
    })
  );
}
