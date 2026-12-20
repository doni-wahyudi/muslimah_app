import { db } from '@/db/db';
import type { DailyRoutine, HaidCycle, RoutineLog } from '@/db/types';
import { addDaysToKey, inclusiveDaysBetween, toDateKey } from '@/utils/date';
import { createId } from '@/utils/id';

/**
 * Check whether a specific YYYY-MM-DD date falls inside any recorded Haid cycle.
 */
export function isDateInHaidCycle(dateKey: string, cycles: HaidCycle[]): boolean {
  return cycles.some((cycle) => {
    if (cycle.deletedAt !== null) return false;
    if (dateKey < cycle.startDate) return false;
    if (cycle.endDate === null) return true;
    return dateKey <= cycle.endDate;
  });
}

/**
 * Return the currently active (open) Haid cycle, if any.
 */
export function getActiveHaidCycle(cycles: HaidCycle[]): HaidCycle | undefined {
  return cycles.find((c) => c.deletedAt === null && c.endDate === null);
}

/**
 * Toggle Mode Haid ON (create new open cycle) or OFF (close active cycle).
 * Returns the created/closed cycle and day count when ended.
 */
export async function toggleHaidMode(options?: {
  todayKey?: string;
  isRamadan?: boolean;
}): Promise<{ active: boolean; cycle: HaidCycle; durationDays?: number }> {
  const todayKey = options?.todayKey ?? toDateKey();
  const now = Date.now();
  const allCycles = await db.haidCycles.filter((c) => c.deletedAt === null).toArray();
  const active = getActiveHaidCycle(allCycles);

  if (active) {
    const endDate = todayKey < active.startDate ? active.startDate : todayKey;
    const durationDays = inclusiveDaysBetween(active.startDate, endDate);
    const updated: HaidCycle = {
      ...active,
      endDate,
      qadhaDaysRecorded: active.isRamadan ? durationDays : active.qadhaDaysRecorded,
      updatedAt: now,
      syncStatus: 'pending'
    };
    await db.haidCycles.put(updated);
    return { active: false, cycle: updated, durationDays };
  }

  const created: HaidCycle = {
    id: createId(),
    startDate: todayKey,
    endDate: null,
    isRamadan: Boolean(options?.isRamadan),
    qadhaDaysRecorded: 0,
    notes: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    syncStatus: 'pending'
  };
  await db.haidCycles.add(created);
  return { active: true, cycle: created };
}

export interface HaidFiqhInsight {
  activeDayNumber: number;
  exceedsMaxHaidDays: boolean; // Mazhab Syafi'i max haid = 15 hari
  statusHeadline: string;
  guidanceText: string;
  suciDaysSinceLastCycle: number | null;
  shortSuciWarning: boolean; // Masa suci minimal 15 hari
}

/**
 * Provide practical Shafi'i fiqh guidance for an active Haid cycle (15-day maximum haid
 * and 15-day minimum suci interval between cycles).
 */
export function getHaidFiqhInsight(
  activeCycle: HaidCycle | undefined,
  allCycles: HaidCycle[],
  todayKey: string = toDateKey()
): HaidFiqhInsight | null {
  if (!activeCycle) return null;

  const activeDayNumber =
    todayKey >= activeCycle.startDate
      ? inclusiveDaysBetween(activeCycle.startDate, todayKey)
      : 1;
  const exceedsMaxHaidDays = activeDayNumber > 15;

  const previousClosed = allCycles
    .filter(
      (c) =>
        c.deletedAt === null &&
        c.id !== activeCycle.id &&
        c.endDate !== null &&
        c.endDate < activeCycle.startDate
    )
    .sort((a, b) => (b.endDate ?? '').localeCompare(a.endDate ?? ''))[0];

  let suciDaysSinceLastCycle: number | null = null;
  let shortSuciWarning = false;

  if (previousClosed?.endDate) {
    const gap = inclusiveDaysBetween(previousClosed.endDate, activeCycle.startDate) - 2;
    suciDaysSinceLastCycle = Math.max(0, gap);
    shortSuciWarning = suciDaysSinceLastCycle < 15;
  }

  const statusHeadline = exceedsMaxHaidDays
    ? `Hari ke-${activeDayNumber} (Melewati batas 15 hari haid)`
    : `Mode Haid aktif \u00B7 Hari ke-${activeDayNumber}`;

  const guidanceText = exceedsMaxHaidDays
    ? 'Dalam fiqih Mazhab Syafi\'i, batas maksimal haid adalah 15 hari. Darah setelah hari ke-15 berpotensi istihadhah: dianjurkan mandi wajib, berwudhu tiap masuk waktu sholat, dan berkonsultasi dengan ustadzah/tenaga medis bila diperlukan.'
    : shortSuciWarning
      ? `Jarak suci dari siklus sebelumnya sekitar ${suciDaysSinceLastCycle} hari (kurang dari minimal suci 15 hari). Catat hari keluarnya darah agar mudah ditanyakan saat perlu kepastian fiqih.`
      : 'Rutinitas sholat dan puasa hari ini dijeda tanpa memutus capaian pekanan. Amalan pengganti dzikir dan menyimak kajian sudah disiapkan.';

  return {
    activeDayNumber,
    exceedsMaxHaidDays,
    statusHeadline,
    guidanceText,
    suciDaysSinceLastCycle,
    shortSuciWarning
  };
}

export const MANDI_WAJIB_STEPS = [
  'Niat mandi wajib dalam hati untuk mengangkat hadats besar karena Allah Ta\'ala.',
  'Mencuci kedua telapak tangan, lalu membersihkan bagian tubuh yang terkena najis.',
  'Berwudhu dengan sempurna sebagaimana wudhu hendak sholat.',
  'Menyiram kepala 3 kali hingga air meresap sampai ke pangkal rambut.',
  'Meratakan air ke seluruh tubuh dimulai dari sisi kanan lalu sisi kiri hingga merata.'
];

/**
 * Compute consecutive-day streak for a routine while honoring Mode Haid.
 * For prayer/fast routines, days inside a Haid cycle act as graceful pauses
 * (they neither break nor artificially inflate the streak).
 */
export function calculateRoutineStreak(
  routine: DailyRoutine,
  logs: RoutineLog[],
  cycles: HaidCycle[],
  referenceDateKey: string = toDateKey(),
  maxLookbackDays = 90
): number {
  const completedDates = new Set(
    logs
      .filter((l) => l.routineId === routine.id && l.deletedAt === null && l.completed)
      .map((l) => l.dateKey)
  );

  let streak = 0;
  let cursor = referenceDateKey;

  for (let i = 0; i < maxLookbackDays; i += 1) {
    const isCompleted = completedDates.has(cursor);
    const isPausedByHaid = routine.isPrayerOrFast && isDateInHaidCycle(cursor, cycles);

    if (isCompleted) {
      streak += 1;
    } else if (isPausedByHaid) {
      // Graceful pause: continue checking earlier days without breaking streak
    } else if (i === 0) {
      // Today not completed yet: allow checking from yesterday so streak stays alive all day
    } else {
      break;
    }

    cursor = addDaysToKey(cursor, -1);
  }

  return streak;
}
