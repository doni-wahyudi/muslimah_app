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
