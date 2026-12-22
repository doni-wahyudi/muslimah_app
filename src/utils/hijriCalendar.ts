import { parseDateKey, toDateKey } from './date';

export interface HijriDateParts {
  day: number;
  month: number; // 1 = Muharram .. 9 = Ramadan .. 12 = Dzulhijjah
  year: number;
  monthName: string;
  monthShort: string;
}

export type FastingMarkerKind =
  | 'ramadan'
  | 'haram'
  | 'sunnah_utama'
  | 'sunnah_pekanan'
  | 'none';

export interface FastingBadge {
  id: 'ramadan' | 'haram' | 'arafah' | 'asyura' | 'tasua' | 'ayyamul_bidh' | 'senin' | 'kamis';
  label: string;
  shortLabel: string;
  kind: Exclude<FastingMarkerKind, 'none'>;
  note: string;
}

export interface DayFastingInfo {
  primaryKind: FastingMarkerKind;
  badges: FastingBadge[];
  isSyawalSeason: boolean;
  specialOccasion: string | null;
}

export interface HijriCalendarCell {
  dateKey: string;
  gregorianDay: number;
  gregorianMonth: number; // 0-11
  gregorianYear: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  hijri: HijriDateParts | null;
  fasting: DayFastingInfo;
}

export interface HijriMonthGrid {
  year: number;
  monthIndex: number; // 0-11
  monthTitle: string;
  hijriSpanLabel: string;
  cells: HijriCalendarCell[];
  stats: {
    ramadanDays: number;
    sunnahDays: number;
    sunnahUtamaDays: number;
    seninKamisDays: number;
    haramDays: number;
  };
}

export interface RamadanCountdown {
  phase: 'upcoming' | 'active';
  hijriYear: number;
  daysRemaining: number; // 0 when active
  dayOfRamadan: number | null; // 1-30 when active
  targetDateKey: string | null; // YYYY-MM-DD of 1 Ramadan when upcoming
  label: string;
  shortLabel: string;
}

export interface UpcomingIslamicHighlight {
  dateKey: string;
  title: string;
  hijriLabel: string;
  kind: 'ramadan' | 'haram' | 'sunnah_utama';
  daysFromToday: number;
}

export const HIJRI_MONTH_NAMES: readonly string[] = [
  'Muharram',
  'Safar',
  'Rabiul Awal',
  'Rabiul Akhir',
  'Jumadil Awal',
  'Jumadil Akhir',
  'Rajab',
  'Syakban',
  'Ramadan',
  'Syawal',
  'Dzulqadah',
  'Dzulhijjah'
];

export const HIJRI_MONTH_SHORT: readonly string[] = [
  'Muh',
  'Saf',
  'R.Aw',
  'R.Ak',
  'J.Aw',
  'J.Ak',
  'Raj',
  'Syb',
  'Rmd',
  'Syw',
  'Dzq',
  'Dzh'
];

const WEEKDAY_LABELS_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;
export { WEEKDAY_LABELS_ID };

let cachedHijriPartsFormatter: Intl.DateTimeFormat | null | undefined;

function getHijriPartsFormatter(): Intl.DateTimeFormat | null {
  if (cachedHijriPartsFormatter !== undefined) return cachedHijriPartsFormatter;
  try {
    cachedHijriPartsFormatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric'
    });
  } catch {
    cachedHijriPartsFormatter = null;
  }
  return cachedHijriPartsFormatter;
}

/**
 * Extract numeric Hijri date parts (Umm al-Qura) with consistent Bahasa Indonesia month names.
 */
export function getHijriDateParts(date: Date): HijriDateParts | null {
  const formatter = getHijriPartsFormatter();
  if (!formatter) return null;

  try {
    const parts = formatter.formatToParts(date);
    const day = Number.parseInt(parts.find((p) => p.type === 'day')?.value ?? '', 10);
    const month = Number.parseInt(parts.find((p) => p.type === 'month')?.value ?? '', 10);
    const year = Number.parseInt(parts.find((p) => p.type === 'year')?.value ?? '', 10);
    if (!Number.isFinite(day) || !Number.isFinite(month) || !Number.isFinite(year)) {
      return null;
    }
    if (month < 1 || month > 12) return null;

    return {
      day,
      month,
      year,
      monthName: HIJRI_MONTH_NAMES[month - 1],
      monthShort: HIJRI_MONTH_SHORT[month - 1]
    };
  } catch {
    return null;
  }
}

/**
 * Format numeric Hijri parts cleanly, e.g. "13 Rajab 1448 H".
 */
export function formatHijriPartsLabel(hijri: HijriDateParts | null): string {
  if (!hijri) return '';
  return `${hijri.day} ${hijri.monthName} ${hijri.year} H`;
}

/**
 * Classify a calendar date for Ramadan, forbidden fasting days (haram), and Sunnah fasts.
 * Precedence follows standard fiqh:
 *   1. Haram (1 Syawal, 10-13 Dzulhijjah) overrides Ayyamul Bidh (13 Dzulhijjah) & Senin/Kamis.
 *   2. Ramadan (month 9) overrides Sunnah fasts.
 *   3. Sunnah utama (Arafah, Asyura, Tasua, Ayyamul Bidh) may coincide with Senin/Kamis; both badges are returned.
 */
export function getDayFastingInfo(
  date: Date,
  hijri: HijriDateParts | null = getHijriDateParts(date)
): DayFastingInfo {
  const badges: FastingBadge[] = [];
  let isSyawalSeason = false;
  let specialOccasion: string | null = null;

  if (hijri) {
    // 1. Forbidden fasting days (Haram berpuasa)
    if (hijri.month === 10 && hijri.day === 1) {
      specialOccasion = 'Idul Fitri';
      return {
        primaryKind: 'haram',
        badges: [
          {
            id: 'haram',
            label: 'Dilarang Berpuasa (Idul Fitri)',
            shortLabel: 'Idul Fitri',
            kind: 'haram',
            note: '1 Syawal adalah Hari Raya Idul Fitri. Dilarang berpuasa pada hari ini.'
          }
        ],
        isSyawalSeason: false,
        specialOccasion
      };
    }

    if (hijri.month === 12 && hijri.day === 10) {
      specialOccasion = 'Idul Adha';
      return {
        primaryKind: 'haram',
        badges: [
          {
            id: 'haram',
            label: 'Dilarang Berpuasa (Idul Adha)',
            shortLabel: 'Idul Adha',
            kind: 'haram',
            note: '10 Dzulhijjah adalah Hari Raya Idul Adha. Dilarang berpuasa pada hari ini.'
          }
        ],
        isSyawalSeason: false,
        specialOccasion
      };
    }

    if (hijri.month === 12 && hijri.day >= 11 && hijri.day <= 13) {
      specialOccasion = 'Hari Tasyrik';
      return {
        primaryKind: 'haram',
        badges: [
          {
            id: 'haram',
            label: `Dilarang Berpuasa (Hari Tasyrik)`,
            shortLabel: 'Tasyrik',
            kind: 'haram',
            note: `${hijri.day} Dzulhijjah termasuk Hari Tasyrik (11–13 Dzulhijjah), hari makan, minum, dan dzikir.`
          }
        ],
        isSyawalSeason: false,
        specialOccasion
      };
    }

    // 2. Ramadan obligatory fasting month
    if (hijri.month === 9) {
      specialOccasion =
        hijri.day === 1
          ? 'Awal Ramadan'
          : hijri.day >= 21 && hijri.day % 2 === 1
            ? 'Malam Ganjil Lailatul Qadar'
            : null;
      return {
        primaryKind: 'ramadan',
        badges: [
          {
            id: 'ramadan',
            label: `Puasa Ramadan (Hari ke-${hijri.day})`,
            shortLabel: `Ramadan ${hijri.day}`,
            kind: 'ramadan',
            note:
              hijri.day >= 21
                ? '10 hari terakhir Ramadan. Perbanyak tilawah, dzikir, dan doa di malam ganjil.'
                : 'Ibadah puasa wajib bulan suci Ramadan. Niatkan sebelum Subuh.'
          }
        ],
        isSyawalSeason: false,
        specialOccasion
      };
    }

    // Notable non-fasting/contextual Islamic dates
    if (hijri.month === 10 && hijri.day >= 2) {
      isSyawalSeason = true;
    }
    if (hijri.month === 1 && hijri.day === 1) {
      specialOccasion = 'Tahun Baru Hijriah';
    } else if (hijri.month === 7 && hijri.day === 27) {
      specialOccasion = "Isra' Mi'raj";
    } else if (hijri.month === 8 && hijri.day === 15) {
      specialOccasion = 'Nisfu Syakban';
    }

    // 3. Major Sunnah fasts
    if (hijri.month === 12 && hijri.day === 9) {
      specialOccasion = 'Hari Arafah';
      badges.push({
        id: 'arafah',
        label: 'Puasa Arafah (9 Dzulhijjah)',
        shortLabel: 'Arafah',
        kind: 'sunnah_utama',
        note: 'Puasa sunnah utama bagi yang tidak sedang berhaji.'
      });
    } else if (hijri.month === 1 && hijri.day === 10) {
      specialOccasion = 'Hari Asyura';
      badges.push({
        id: 'asyura',
        label: 'Puasa Asyura (10 Muharram)',
        shortLabel: 'Asyura',
        kind: 'sunnah_utama',
        note: 'Dianjurkan juga berpuasa Tasua (9 Muharram) sebagai pendamping.'
      });
    } else if (hijri.month === 1 && hijri.day === 9) {
      specialOccasion = 'Hari Tasua';
      badges.push({
        id: 'tasua',
        label: 'Puasa Tasua (9 Muharram)',
        shortLabel: 'Tasua',
        kind: 'sunnah_utama',
        note: 'Puasa sunnah sehari sebelum Asyura (10 Muharram).'
      });
    } else if (hijri.day === 13 || hijri.day === 14 || hijri.day === 15) {
      badges.push({
        id: 'ayyamul_bidh',
        label: `Puasa Ayyamul Bidh (${hijri.day} ${hijri.monthName})`,
        shortLabel: 'Ayyamul Bidh',
        kind: 'sunnah_utama',
        note: 'Puasa tiga hari pertengahan bulan Hijriah (13, 14, dan 15).'
      });
    }
  }

  // 4. Weekly Sunnah fasts (Monday / Thursday)
  const dow = date.getDay();
  if (dow === 1) {
    badges.push({
      id: 'senin',
      label: 'Puasa Sunnah Senin',
      shortLabel: 'Senin',
      kind: 'sunnah_pekanan',
      note: 'Hari diangkatnya amal, dianjurkan sahur sebelum Subuh.'
    });
  } else if (dow === 4) {
    badges.push({
      id: 'kamis',
      label: 'Puasa Sunnah Kamis',
      shortLabel: 'Kamis',
      kind: 'sunnah_pekanan',
      note: 'Amalan sunnah pekanan yang meringankan hati.'
    });
  }

  let primaryKind: FastingMarkerKind = 'none';
  if (badges.some((b) => b.kind === 'sunnah_utama')) {
    primaryKind = 'sunnah_utama';
  } else if (badges.some((b) => b.kind === 'sunnah_pekanan')) {
    primaryKind = 'sunnah_pekanan';
  }

  return {
    primaryKind,
    badges,
    isSyawalSeason,
    specialOccasion
  };
}

/**
 * Format a compact span of Hijri months covered by the Gregorian month's active days,
 * e.g. "Rajab – Syakban 1448 H" or "Ramadan 1448 H".
 */
function buildHijriSpanLabel(cells: HijriCalendarCell[]): string {
  const inMonthHijri = cells.filter((c) => c.inCurrentMonth && c.hijri !== null).map((c) => c.hijri!);
  if (inMonthHijri.length === 0) return '';

  const first = inMonthHijri[0];
  const last = inMonthHijri[inMonthHijri.length - 1];

  if (first.month === last.month && first.year === last.year) {
    return `${first.monthName} ${first.year} H`;
  }
  if (first.year === last.year) {
    return `${first.monthName} – ${last.monthName} ${first.year} H`;
  }
  return `${first.monthName} ${first.year} – ${last.monthName} ${last.year} H`;
}

/**
 * Build a Monday-first Gregorian month grid annotated with Hijri dates and fasting markers.
 */
export function buildHijriMonthGrid(
  year: number,
  monthIndex: number,
  todayKey: string = toDateKey()
): HijriMonthGrid {
  const firstOfMonth = new Date(year, monthIndex, 1, 12, 0, 0);
  const daysInMonth = new Date(year, monthIndex + 1, 0, 12, 0, 0).getDate();
  // Monday-first offset: Sun (0) -> 6, Mon (1) -> 0, ...
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const cells: HijriCalendarCell[] = [];
  const stats = {
    ramadanDays: 0,
    sunnahDays: 0,
    sunnahUtamaDays: 0,
    seninKamisDays: 0,
    haramDays: 0
  };

  for (let i = 0; i < totalCells; i++) {
    const dt = new Date(year, monthIndex, 1 - startOffset + i, 12, 0, 0);
    const key = toDateKey(dt);
    const inCurrentMonth = dt.getMonth() === monthIndex && dt.getFullYear() === year;
    const hijri = getHijriDateParts(dt);
    const fasting = getDayFastingInfo(dt, hijri);

    if (inCurrentMonth) {
      if (fasting.primaryKind === 'ramadan') stats.ramadanDays += 1;
      if (fasting.primaryKind === 'haram') stats.haramDays += 1;
      if (fasting.primaryKind === 'sunnah_utama' || fasting.primaryKind === 'sunnah_pekanan') {
        stats.sunnahDays += 1;
      }
      if (fasting.badges.some((b) => b.kind === 'sunnah_utama')) {
        stats.sunnahUtamaDays += 1;
      }
      if (fasting.badges.some((b) => b.id === 'senin' || b.id === 'kamis')) {
        stats.seninKamisDays += 1;
      }
    }

    cells.push({
      dateKey: key,
      gregorianDay: dt.getDate(),
      gregorianMonth: dt.getMonth(),
      gregorianYear: dt.getFullYear(),
      inCurrentMonth,
      isToday: key === todayKey,
      hijri,
      fasting
    });
  }

  const rawTitle = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric'
  }).format(firstOfMonth);
  const monthTitle = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);

  return {
    year,
    monthIndex,
    monthTitle,
    hijriSpanLabel: buildHijriSpanLabel(cells),
    cells,
    stats
  };
}

/**
 * Compute days remaining until the next 1 Ramadan (or current day of Ramadan if active).
 */
export function getRamadanCountdown(todayKey: string = toDateKey()): RamadanCountdown | null {
  const today = parseDateKey(todayKey);
  const todayHijri = getHijriDateParts(today);
  if (!todayHijri) return null;

  if (todayHijri.month === 9) {
    return {
      phase: 'active',
      hijriYear: todayHijri.year,
      daysRemaining: 0,
      dayOfRamadan: todayHijri.day,
      targetDateKey: null,
      label: `Ramadan hari ke-${todayHijri.day}`,
      shortLabel: `Ramadan ke-${todayHijri.day}`
    };
  }

  for (let delta = 1; delta <= 400; delta++) {
    const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate() + delta, 12, 0, 0);
    const hijri = getHijriDateParts(cursor);
    if (hijri && hijri.month === 9 && hijri.day === 1) {
      const targetDateKey = toDateKey(cursor);
      return {
        phase: 'upcoming',
        hijriYear: hijri.year,
        daysRemaining: delta,
        dayOfRamadan: null,
        targetDateKey,
        label: `${delta} hari menuju Ramadan ${hijri.year} H`,
        shortLabel: `Ramadan ${delta} hr lagi`
      };
    }
  }

  return null;
}

/**
 * Collect upcoming major Islamic & fasting milestones from todayKey (max `limit` items).
 */
export function getUpcomingIslamicHighlights(
  todayKey: string = toDateKey(),
  limit = 4,
  searchDays = 370
): UpcomingIslamicHighlight[] {
  const today = parseDateKey(todayKey);
  const results: UpcomingIslamicHighlight[] = [];
  const seenKeys = new Set<string>();

  for (let delta = 0; delta <= searchDays && results.length < limit; delta++) {
    const dt = new Date(today);
    dt.setDate(today.getDate() + delta);
    const hijri = getHijriDateParts(dt);
    if (!hijri) continue;

    let candidate: { id: string; title: string; kind: UpcomingIslamicHighlight['kind'] } | null =
      null;

    if (hijri.month === 9 && hijri.day === 1) {
      candidate = { id: `ramadan-${hijri.year}`, title: `Awal Ramadan ${hijri.year} H`, kind: 'ramadan' };
    } else if (hijri.month === 10 && hijri.day === 1) {
      candidate = { id: `fitri-${hijri.year}`, title: 'Hari Raya Idul Fitri', kind: 'haram' };
    } else if (hijri.month === 12 && hijri.day === 9) {
      candidate = { id: `arafah-${hijri.year}`, title: 'Puasa Arafah', kind: 'sunnah_utama' };
    } else if (hijri.month === 12 && hijri.day === 10) {
      candidate = { id: `adha-${hijri.year}`, title: 'Hari Raya Idul Adha', kind: 'haram' };
    } else if (hijri.month === 1 && hijri.day === 9) {
      candidate = { id: `tasua-${hijri.year}`, title: 'Puasa Tasua', kind: 'sunnah_utama' };
    } else if (hijri.month === 1 && hijri.day === 10) {
      candidate = { id: `asyura-${hijri.year}`, title: 'Puasa Asyura', kind: 'sunnah_utama' };
    } else if (hijri.month !== 9 && hijri.month !== 12 && hijri.day === 13) {
      candidate = {
        id: `ab-${hijri.year}-${hijri.month}`,
        title: `Ayyamul Bidh ${hijri.monthName}`,
        kind: 'sunnah_utama'
      };
    }

    if (candidate && !seenKeys.has(candidate.id)) {
      seenKeys.add(candidate.id);
      results.push({
        dateKey: toDateKey(dt),
        title: candidate.title,
        hijriLabel: `${hijri.day} ${hijri.monthName} ${hijri.year} H`,
        kind: candidate.kind,
        daysFromToday: delta
      });
    }
  }

  return results;
}
