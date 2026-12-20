import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/db';
import type { DailyRoutine, HaidCycle, RoutineLog } from '@/db/types';
import {
  calculateRoutineStreak,
  isDateInHaidCycle,
  toggleHaidMode
} from '@/features/rencana/haidService';

function makeRoutine(overrides: Partial<DailyRoutine> = {}): DailyRoutine {
  return {
    id: 'rt-1',
    title: 'Sholat Subuh',
    altTitle: 'Dzikir Pagi',
    zone: 'subuh_pagi',
    isPrayerOrFast: true,
    targetCount: null,
    targetUnit: null,
    orderIndex: 0,
    isActive: true,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    syncStatus: 'local',
    ...overrides
  };
}

function makeLog(routineId: string, dateKey: string, completed = true): RoutineLog {
  return {
    id: `log-${routineId}-${dateKey}`,
    routineId,
    dateKey,
    completed,
    countValue: completed ? 1 : 0,
    usedHaidAlt: false,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    syncStatus: 'local'
  };
}

describe('Mode Haid & Streak Preservation', () => {
  beforeEach(async () => {
    await db.haidCycles.clear();
  });

  it('activates and ends a Haid cycle and records Ramadan Qadha days', async () => {
    const started = await toggleHaidMode({ todayKey: '2026-03-10', isRamadan: true });
    expect(started.active).toBe(true);
    expect(started.cycle.endDate).toBeNull();

    const ended = await toggleHaidMode({ todayKey: '2026-03-15' });
    expect(ended.active).toBe(false);
    expect(ended.durationDays).toBe(6);
    expect(ended.cycle.qadhaDaysRecorded).toBe(6);
  });

  it('preserves prayer routine streak across a Haid cycle without breaking', () => {
    const routine = makeRoutine({ isPrayerOrFast: true });
    const cycles: HaidCycle[] = [
      {
        id: 'hc-1',
        startDate: '2026-12-13',
        endDate: '2026-12-15',
        isRamadan: false,
        qadhaDaysRecorded: 0,
        notes: null,
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        syncStatus: 'local'
      }
    ];

    expect(isDateInHaidCycle('2026-12-14', cycles)).toBe(true);
    expect(isDateInHaidCycle('2026-12-16', cycles)).toBe(false);

    // Completed Dec 11, Dec 12, paused Dec 13-15 (haid), resumed Dec 16 -> streak = 3
    const logs = [
      makeLog('rt-1', '2026-12-11'),
      makeLog('rt-1', '2026-12-12'),
      makeLog('rt-1', '2026-12-16')
    ];

    const streak = calculateRoutineStreak(routine, logs, cycles, '2026-12-16');
    expect(streak).toBe(3);
  });

  it('does NOT pause non-prayer routines during Haid cycle', () => {
    const waterRoutine = makeRoutine({ id: 'rt-water', isPrayerOrFast: false });
    const cycles: HaidCycle[] = [
      {
        id: 'hc-2',
        startDate: '2026-12-14',
        endDate: '2026-12-15',
        isRamadan: false,
        qadhaDaysRecorded: 0,
        notes: null,
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        syncStatus: 'local'
      }
    ];
    const logs = [makeLog('rt-water', '2026-12-13'), makeLog('rt-water', '2026-12-16')];
    expect(calculateRoutineStreak(waterRoutine, logs, cycles, '2026-12-16')).toBe(1);
  });
});
