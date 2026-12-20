/**
 * Format a numeric value as Indonesian Rupiah without decimals.
 */
export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safe < 0 ? '-' : '';
  return `${sign}Rp ${Math.abs(safe).toLocaleString('id-ID')}`;
}

/**
 * Formats Rupiah normally or masks digits when Discreet Balance Mode is active.
 */
export function formatRupiahDiscreet(amount: number, hidden: boolean): string {
  if (hidden) return 'Rp \u2022\u2022\u2022\u2022\u2022\u2022';
  return formatRupiah(amount);
}

/**
 * Parse a user-typed currency string into a non-negative integer.
 */
export function parseRupiahInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}
