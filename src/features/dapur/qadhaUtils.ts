import type { Challenge, ChallengeLog, HaidCycle, QadhaFastEntry } from '@/db/types';
import { inclusiveDaysBetween, toDateKey } from '@/utils/date';

export interface QadhaSummary {
  totalOwed: number;
  totalCompleted: number;
  remaining: number;
  unimportedRamadanCycles: HaidCycle[];
}

/**
 * Compute overall Qadha Puasa progress and list closed Ramadan Haid cycles not yet imported.
 */
export function getQadhaSummary(
  entries: QadhaFastEntry[],
  haidCycles: HaidCycle[]
): QadhaSummary {
  const activeEntries = entries.filter((e) => e.deletedAt === null);
  const importedCycleIds = new Set(
    activeEntries.map((e) => e.sourceCycleId).filter((id): id is string => Boolean(id))
  );

  let totalOwed = 0;
  let totalCompleted = 0;

  for (const entry of activeEntries) {
    totalOwed += Math.max(0, entry.totalDaysOwed);
    totalCompleted += Math.min(entry.totalDaysOwed, entry.completedDates.length);
  }

  const unimportedRamadanCycles = haidCycles.filter(
    (c) =>
      c.deletedAt === null &&
      c.isRamadan &&
      c.endDate !== null &&
      c.qadhaDaysRecorded > 0 &&
      !importedCycleIds.has(c.id)
  );

  return {
    totalOwed,
    totalCompleted,
    remaining: Math.max(0, totalOwed - totalCompleted),
    unimportedRamadanCycles
  };
}

export interface ChallengeProgress {
  totalDays: number;
  currentDay: number;
  totalSlots: number;
  completedSlots: number;
  percent: number;
  isActiveToday: boolean;
}

/**
 * Calculate overall completion percentage and day position of an interval challenge.
 */
export function getChallengeProgress(
  challenge: Challenge,
  logs: ChallengeLog[],
  todayKey: string = toDateKey()
): ChallengeProgress {
  const totalDays = inclusiveDaysBetween(challenge.startDate, challenge.endDate);
  const isActiveToday = todayKey >= challenge.startDate && todayKey <= challenge.endDate;
  const currentDay =
    todayKey < challenge.startDate
      ? 0
      : todayKey > challenge.endDate
        ? totalDays
        : inclusiveDaysBetween(challenge.startDate, todayKey);

  const totalSlots = Math.max(1, totalDays * Math.max(1, challenge.habitItems.length));
  const completedSlots = logs.filter(
    (l) =>
      l.deletedAt === null &&
      l.challengeId === challenge.id &&
      l.completed &&
      l.dateKey >= challenge.startDate &&
      l.dateKey <= challenge.endDate
  ).length;

  const percent = Math.min(100, Math.round((completedSlots / totalSlots) * 100));

  return {
    totalDays,
    currentDay,
    totalSlots,
    completedSlots,
    percent,
    isActiveToday
  };
}
