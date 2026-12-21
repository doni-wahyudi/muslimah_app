import type { DailyPrayerSchedule } from './prayer';

export type TimeOfDayPeriod = 'pagi' | 'siang' | 'senja' | 'malam';
export type PrayerBannerMode = 'auto' | 'pagi' | 'senja' | 'malam';

export interface TimeOfDayMood {
  period: TimeOfDayPeriod;
  greetingLabel: string;
  washClass: string;
  bannerBgPath: string;
  isDarkSurface: boolean;
  labelShort: string;
}

const MOOD_MAP: Record<TimeOfDayPeriod, TimeOfDayMood> = {
  pagi: {
    period: 'pagi',
    greetingLabel: 'Pagi yang tenang',
    washClass: 'safa-tod-pagi',
    bannerBgPath: 'illustrations/prayer-bg-pagi.webp',
    isDarkSurface: false,
    labelShort: 'Pagi'
  },
  siang: {
    period: 'siang',
    greetingLabel: 'Siang penuh berkah',
    washClass: 'safa-tod-siang',
    bannerBgPath: 'illustrations/prayer-bg-pagi.webp',
    isDarkSurface: false,
    labelShort: 'Siang'
  },
  senja: {
    period: 'senja',
    greetingLabel: 'Petang yang teduh',
    washClass: 'safa-tod-senja',
    bannerBgPath: 'illustrations/prayer-bg-senja.webp',
    isDarkSurface: false,
    labelShort: 'Senja'
  },
  malam: {
    period: 'malam',
    greetingLabel: 'Malam penuh syukur',
    washClass: 'safa-tod-malam',
    bannerBgPath: 'illustrations/prayer-bg-malam.webp',
    isDarkSurface: true,
    labelShort: 'Malam'
  }
};

/**
 * Computes the adaptive time-of-day mood using real prayer times when provided,
 * falling back cleanly to local clock hours. Supports manual override ('pagi' | 'senja' | 'malam').
 */
export function getTimeOfDayMood(
  date: Date = new Date(),
  prayerSchedule?: DailyPrayerSchedule,
  overrideMode: PrayerBannerMode = 'auto'
): TimeOfDayMood {
  if (overrideMode !== 'auto') {
    return MOOD_MAP[overrideMode];
  }

  if (prayerSchedule && prayerSchedule.slots.length === 5) {
    const nowMs = date.getTime();
    const fajr = prayerSchedule.slots.find((s) => s.id === 'fajr')?.time.getTime();
    const dhuhr = prayerSchedule.slots.find((s) => s.id === 'dhuhr')?.time.getTime();
    const asr = prayerSchedule.slots.find((s) => s.id === 'asr')?.time.getTime();
    const isha = prayerSchedule.slots.find((s) => s.id === 'isha')?.time.getTime();

    if (fajr && dhuhr && asr && isha) {
      if (nowMs >= isha || nowMs < fajr) return MOOD_MAP.malam;
      if (nowMs >= asr) return MOOD_MAP.senja;
      if (nowMs >= dhuhr) return MOOD_MAP.siang;
      return MOOD_MAP.pagi;
    }
  }

  const hour = date.getHours();
  if (hour >= 4 && hour < 11) return MOOD_MAP.pagi;
  if (hour >= 11 && hour < 15) return MOOD_MAP.siang;
  if (hour >= 15 && hour < 19) return MOOD_MAP.senja;
  return MOOD_MAP.malam;
}
