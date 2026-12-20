import { describe, expect, it } from 'vitest';
import { formatRupiah, parseRupiahInput } from '@/utils/currency';
import { getWeekDates, inclusiveDaysBetween } from '@/utils/date';
import { createId } from '@/utils/id';

describe('Core utilities', () => {
  it('formats and parses Rupiah cleanly', () => {
    expect(formatRupiah(14850000)).toBe('Rp 14.850.000');
    expect(formatRupiah(-50000)).toBe('-Rp 50.000');
    expect(parseRupiahInput('Rp 75.000')).toBe(75000);
    expect(parseRupiahInput('')).toBe(0);
  });

  it('builds a Monday-to-Sunday week starting on Monday', () => {
    const week = getWeekDates('2026-12-16'); // Wednesday
    expect(week).toHaveLength(7);
    expect(week[0].dayShort).toBe('Sen');
    expect(week[0].dateKey).toBe('2026-12-14');
    expect(week[6].dayShort).toBe('Min');
    expect(week[6].dateKey).toBe('2026-12-20');
  });

  it('computes inclusive day counts', () => {
    expect(inclusiveDaysBetween('2026-12-10', '2026-12-10')).toBe(1);
    expect(inclusiveDaysBetween('2026-12-10', '2026-12-16')).toBe(7);
  });

  it('generates distinct UUID strings', () => {
    const a = createId();
    const b = createId();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(32);
  });
});
