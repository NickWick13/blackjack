/**
 * Format a money amount for display.
 *
 * Payouts are kept mathematically exact (a $25 blackjack pays $37.50, not $37),
 * so amounts can carry a half. Whole amounts print without decimals; anything
 * else prints with two.
 *
 * @param amount - Money amount
 * @returns Display string without a currency symbol
 *
 * @example
 * formatMoney(25000)  // "25000"
 * formatMoney(62.5)   // "62.50"
 */
export function formatMoney(amount: number): string {
  if (!Number.isFinite(amount)) return '0';
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
}
