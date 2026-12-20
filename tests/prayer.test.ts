import { describe, expect, it } from 'vitest';
import { calculateDailyPrayers, INDONESIA_CITIES } from '@/utils/prayer';

describe('calculateDailyPrayers (Kemenag RI offline)', () => {
  it('computes 5 chronological prayer slots for Jakarta', () => {
    const jakarta = INDONESIA_CITIES.find((c) => c.id === 'jakarta')!;
    const sampleDate = new Date('2026-12-16T09:30:00+07:00'); // 16 Dec 2026 09:30 WIB
    const schedule = calculateDailyPrayers(jakarta.lat, jakarta.lng, sampleDate);

    expect(schedule.slots).toHaveLength(5);
    expect(schedule.slots.map((s) => s.label)).toEqual([
      'Subuh',
      'Dzuhur',
      'Ashar',
      'Maghrib',
      'Isya'
    ]);

    for (let i = 1; i < schedule.slots.length; i += 1) {
      expect(schedule.slots[i].time.getTime()).toBeGreaterThan(
        schedule.slots[i - 1].time.getTime()
      );
    }

    expect(schedule.nextPrayer.id).toBe('dhuhr');
    expect(schedule.nextPrayer.isTomorrow).toBe(false);
    expect(schedule.nextPrayer.countdownText).toMatch(/lagi$/);
  });

  it('rolls over to tomorrow Subuh when time is after Isya', () => {
    const surabaya = INDONESIA_CITIES.find((c) => c.id === 'surabaya')!;
    const lateNight = new Date('2026-12-16T23:15:00+07:00'); // 16 Dec 2026 23:15 WIB
    const schedule = calculateDailyPrayers(surabaya.lat, surabaya.lng, lateNight);

    expect(schedule.nextPrayer.id).toBe('fajr');
    expect(schedule.nextPrayer.isTomorrow).toBe(true);
    expect(schedule.slots.every((s) => !s.isNext)).toBe(true);
  });

  it('provides at least 30 Indonesian city presets', () => {
    expect(INDONESIA_CITIES.length).toBeGreaterThanOrEqual(30);
  });
});
