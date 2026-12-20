import { parseDateKey, toDateKey } from './date';

export interface SunnahFastNotice {
  dateKey: string;
  isTomorrow: boolean;
  name: string;
  note: string;
}

function getHijriParts(date: Date): { day: number; month: number } | null {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric'
    }).formatToParts(date);
    const day = Number.parseInt(parts.find((p) => p.type === 'day')?.value ?? '', 10);
    const month = Number.parseInt(parts.find((p) => p.type === 'month')?.value ?? '', 10);
    if (!Number.isFinite(day) || !Number.isFinite(month)) return null;
    return { day, month };
  } catch {
    return null;
  }
}

function detectFastForDate(date: Date): { name: string; note: string } | null {
  const hijri = getHijriParts(date);

  // Skip forbidden fasting days (Eid al-Fitr 1 Syawal, Eid al-Adha 10 Dzulhijjah, Tasyrik 11-13 Dzulhijjah)
  if (hijri) {
    if (hijri.month === 10 && hijri.day === 1) return null;
    if (hijri.month === 12 && hijri.day >= 10 && hijri.day <= 13) return null;
    // Skip Ramadan (obligatory fasting month)
    if (hijri.month === 9) return null;

    if (hijri.month === 12 && hijri.day === 9) {
      return {
        name: 'Puasa Arafah (9 Dzulhijjah)',
        note: 'Puasa sunnah utama bagi yang tidak sedang berhaji.'
      };
    }
    if (hijri.month === 1 && hijri.day === 10) {
      return {
        name: 'Puasa Asyura (10 Muharram)',
        note: 'Dianjurkan juga berpuasa Tasua (9 Muharram).'
      };
    }
    if (hijri.day === 13 || hijri.day === 14 || hijri.day === 15) {
      return {
        name: `Puasa Ayyamul Bidh (${hijri.day} Hijriah)`,
        note: 'Puasa tiga hari pertengahan bulan Hijriah.'
      };
    }
  }

  const dow = date.getDay(); // 1 = Monday, 4 = Thursday
  if (dow === 1) {
    return {
      name: 'Puasa Sunnah Senin',
      note: 'Hari diangkatnya amal, dianjurkan sahur sebelum Subuh.'
    };
  }
  if (dow === 4) {
    return {
      name: 'Puasa Sunnah Kamis',
      note: 'Amalan sunnah pekanan yang meringankan hati.'
    };
  }
  return null;
}

/**
 * Return today's or tomorrow's Sunnah fasting reminder (prioritizing tomorrow so the user
 * can prepare intention and sahur). Automatically suppressed when Mode Haid is active.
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
