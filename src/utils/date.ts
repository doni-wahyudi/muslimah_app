/**
 * Convert a local Date object to YYYY-MM-DD (never UTC-shifted).
 */
export function toDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parse a YYYY-MM-DD key into a local Date at noon to avoid DST edge cases.
 */
export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

/**
 * Add days to a YYYY-MM-DD key and return a new YYYY-MM-DD key.
 */
export function addDaysToKey(dateKey: string, deltaDays: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + deltaDays);
  return toDateKey(dt);
}

/**
 * Compute inclusive day count between two YYYY-MM-DD dates.
 */
export function inclusiveDaysBetween(startKey: string, endKey: string): number {
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  const diffMs = end.getTime() - start.getTime();
  return Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)) + 1);
}

/**
 * Format a Date in natural Bahasa Indonesia, e.g. "Rabu, 16 Desember 2026".
 */
export function formatDateIndo(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

/**
 * Format a short Bahasa Indonesia date, e.g. "16 Des".
 */
export function formatDateShortIndo(dateKey: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short'
  }).format(parseDateKey(dateKey));
}

/**
 * Format a Hijri date in Bahasa Indonesia using the browser's Umm al-Qura calendar.
 */
export function formatHijriIndo(date: Date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('id-ID-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date);
    return formatted.endsWith('H') ? formatted : `${formatted} H`;
  } catch {
    return '';
  }
}

/**
 * Return the 7 date keys (Monday through Sunday) for the week containing baseDate.
 */
export function getWeekDates(baseDateKey: string): Array<{
  dateKey: string;
  dayShort: string;
  dayNumber: number;
  isToday: boolean;
}> {
  const base = parseDateKey(baseDateKey);
  const dayOfWeek = base.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(base);
  monday.setDate(base.getDate() + diffToMonday);

  const todayKey = toDateKey(new Date());
  const shortLabels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

  return Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const key = toDateKey(d);
    return {
      dateKey: key,
      dayShort: shortLabels[idx],
      dayNumber: d.getDate(),
      isToday: key === todayKey
    };
  });
}

/**
 * Format a time Date as HH:MM (24-hour).
 */
export function formatClock(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}
