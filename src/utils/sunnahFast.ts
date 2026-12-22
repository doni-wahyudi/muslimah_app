import { parseDateKey, toDateKey } from './date';
import { getDayFastingInfo } from './hijriCalendar';

export interface SunnahFastNotice {
  dateKey: string;
  isTomorrow: boolean;
  name: string;
  note: string;
}

function detectFastForDate(date: Date): { name: string; note: string } | null {
  const info = getDayFastingInfo(date);
  if (info.primaryKind !== 'sunnah_utama' && info.primaryKind !== 'sunnah_pekanan') {
    return null;
  }
  const primary = info.badges[0];
  if (!primary) return null;
  return {
    name: primary.label,
    note: primary.note
  };
}

/**
 * Return today's or tomorrow's Sunnah fasting reminder (prioritizing today if active).
 * Automatically suppressed when Mode Haid is active.
 */
export function getSunnahFastReminder(
  todayKey: string = toDateKey(),
  haidActive = false
): SunnahFastNotice | null {
  if (haidActive) return null;

  const today = parseDateKey(todayKey);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const tomorrowKey = toDateKey(tomorrow);

  const todayMatch = detectFastForDate(today);
  if (todayMatch) {
    return {
      dateKey: todayKey,
      isTomorrow: false,
      name: todayMatch.name,
      note: todayMatch.note
    };
  }

  const tomorrowMatch = detectFastForDate(tomorrow);
  if (tomorrowMatch) {
    return {
      dateKey: tomorrowKey,
      isTomorrow: true,
      name: tomorrowMatch.name,
      note: tomorrowMatch.note
    };
  }

  return null;
}
