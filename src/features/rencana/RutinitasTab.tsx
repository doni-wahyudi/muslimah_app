import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Minus, Plus, Trash, Flame } from '@phosphor-icons/react';
import { AnimatedCheck } from '@/components/ui/AnimatedCheck';
import { EditorialIllustration } from '@/components/ui/EditorialIllustration';
import { TasbihIcon } from '@/components/icons/SafaIcons';
import { db } from '@/db/db';
import { ROUTINE_ZONES, type DailyRoutine, type RoutineLog } from '@/db/types';
import { seedStarterRoutines } from '@/db/seed';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { EmptyState, LoadingSkeleton } from '@/components/ui/StateViews';
import { useUiStore } from '@/stores/useUiStore';
import { toDateKey } from '@/utils/date';
import { createId } from '@/utils/id';
import { assetUrl } from '@/utils/asset';
import { calculateRoutineStreak, getActiveHaidCycle, getHaidFiqhInsight } from './haidService';

export function RutinitasTab() {
  const navigate = useNavigate();
  const todayKey = toDateKey();
  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const pushToast = useUiStore((s) => s.pushToast);

  const prefs = useLiveQuery(() => db.preferences.get('profile'));
  const routines = useLiveQuery(() =>
    db.dailyRoutines
      .filter((r) => r.deletedAt === null && r.isActive)
      .sortBy('orderIndex')
  );
  const allLogs = useLiveQuery(() =>
    db.routineLogs.filter((l) => l.deletedAt === null).toArray()
  );
  const haidCycles = useLiveQuery(() =>
    db.haidCycles.filter((c) => c.deletedAt === null).toArray()
  );

  if (routines === undefined || allLogs === undefined || haidCycles === undefined) {
    return <LoadingSkeleton label="Memuat rutinitas harian Anda..." />;
  }

  const activeHaid = getActiveHaidCycle(haidCycles);
  const haidActive = Boolean(activeHaid);
  const haidInsight = getHaidFiqhInsight(activeHaid, haidCycles, todayKey);
  const lowEnergyMode = Boolean(prefs?.lowEnergyMode);
  const visibleRoutines = lowEnergyMode
    ? routines.filter((r) => r.isPrayerOrFast)
    : routines;

  if (routines.length === 0) {
    return (
      <EmptyState
        title="Belum ada rutinitas harian"
        description="Mulai dengan 6 rutinitas dasar berbasis waktu sholat, atau buat sendiri rutinitas yang sesuai dengan keseharian Anda."
        actionLabel="Buat Rutinitas Baru"
        onAction={() => openQuickAdd('rutinitas')}
        illustration={
          <EditorialIllustration
            src={assetUrl('illustrations/rencana-ibadah.webp')}
            alt="Ilustrasi anime sajadah terlipat, mushaf Al-Qur'an, tasbih kayu, dan lentera bulan sabit"
            width={680}
            height={454}
          />
        }
        secondaryAction={
          <Button
            variant="secondary"
            onClick={async () => {
              await seedStarterRoutines();
              pushToast('6 rutinitas dasar Muslimah berhasil ditambahkan.', 'success');
            }}
          >
            Muat 6 Rutinitas Dasar
          </Button>
        }
      />
    );
  }

  const todayLogMap = new Map<string, RoutineLog>();
  for (const log of allLogs) {
    if (log.dateKey === todayKey) {
      todayLogMap.set(log.routineId, log);
    }
  }

  const upsertLog = async (routine: DailyRoutine, completed: boolean, countValue: number) => {
    const existing = todayLogMap.get(routine.id);
    const now = Date.now();
    if (existing) {
      await db.routineLogs.update(existing.id, {
        completed,
        countValue,
        usedHaidAlt: haidActive && routine.isPrayerOrFast,
        updatedAt: now,
        syncStatus: 'pending'
      });
    } else {
      await db.routineLogs.add({
        id: createId(),
        routineId: routine.id,
        dateKey: todayKey,
        completed,
        countValue,
        usedHaidAlt: haidActive && routine.isPrayerOrFast,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });
    }
  };

  const handleToggleCheck = async (routine: DailyRoutine) => {
    const existing = todayLogMap.get(routine.id);
    const nextDone = !(existing?.completed ?? false);
    const nextCount = routine.targetCount
      ? nextDone
        ? routine.targetCount
        : 0
      : nextDone
        ? 1
        : 0;
    await upsertLog(routine, nextDone, nextCount);
  };

  const handleAdjustCount = async (routine: DailyRoutine, delta: number) => {
    const existing = todayLogMap.get(routine.id);
    const target = routine.targetCount ?? 1;
    const current = existing?.countValue ?? 0;
    const nextCount = Math.max(0, current + delta);
    await upsertLog(routine, nextCount >= target, nextCount);
  };

  const handleArchiveRoutine = async (routine: DailyRoutine) => {
    await db.dailyRoutines.update(routine.id, {
      isActive: false,
      deletedAt: Date.now(),
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
    pushToast(`Rutinitas "${routine.title}" dihapus dari daftar harian.`);
  };

  return (
    <div className="safa-page-enter space-y-4">
      {haidInsight && (
        <div
          role="status"
          className={[
            'grid grid-cols-1 items-center gap-3 rounded-[var(--r-card)] border p-4 text-sm text-[var(--ink-primary)] sm:grid-cols-[minmax(0,1fr)_160px]',
            haidInsight.exceedsMaxHaidDays
              ? 'border-[var(--warning)] bg-[var(--warning-soft)]'
              : 'border-[var(--sage)] bg-[var(--sage-soft)]'
          ].join(' ')}
        >
          <div>
            <strong
              className={[
                'inline-flex items-center gap-1.5',
                haidInsight.exceedsMaxHaidDays ? 'text-[var(--warning)]' : 'text-[var(--sage)]'
              ].join(' ')}
            >
              <TasbihIcon size={17} />
              <span>{haidInsight.statusHeadline}</span>
            </strong>
            <p className="mb-2 mt-1">{haidInsight.guidanceText}</p>
            <Button variant="secondary" onClick={() => navigate('/ibadah')}>
              Buka Bacaan Dzikir &amp; Doa
            </Button>
          </div>
          <EditorialIllustration
            src={assetUrl('illustrations/rencana-ibadah.webp')}
            alt="Ilustrasi anime sajadah terlipat, tasbih kayu, dan lentera hangat"
            width={680}
            height={454}
            className="mx-auto max-w-[170px]"
          />
        </div>
      )}

      {lowEnergyMode && (
        <div
          role="status"
          className="rounded-[var(--r-btn)] border border-[var(--calm)]/40 bg-[var(--calm-soft)] px-4 py-3 text-sm"
        >
          <strong className="text-[var(--calm)]">Mode Hari Berat aktif.</strong> Hanya rutinitas
          ibadah pokok yang ditampilkan agar Anda tidak terbebani hari ini.
        </div>
      )}

      <PaperCard>
        {ROUTINE_ZONES.map((zone) => {
          const items = visibleRoutines.filter((r) => r.zone === zone.id);
          if (items.length === 0) return null;
          const zoneDone = items.filter((r) => todayLogMap.get(r.id)?.completed).length;

          return (
            <div key={zone.id} className="mb-5 last:mb-0">
              <div className="mb-1.5 flex items-center justify-between text-[0.84rem] font-bold text-[var(--ink-muted)]">
                <h2>{zone.label}</h2>
                <span className="tabular">
                  {zoneDone}/{items.length}
                </span>
              </div>

              <ul className="ruled-list">
                {items.map((routine) => {
                  const log = todayLogMap.get(routine.id);
                  const done = Boolean(log?.completed);
                  const countVal = log?.countValue ?? 0;
                  const showAlt = haidActive && routine.isPrayerOrFast && Boolean(routine.altTitle);
                  const displayTitle = showAlt ? routine.altTitle! : routine.title;
                  const streak = calculateRoutineStreak(routine, allLogs, haidCycles, todayKey);

                  return (
                    <li
                      key={routine.id}
                      className="ruled-item flex flex-wrap items-center justify-between gap-2 py-2.5"
                    >
                      <label
                        htmlFor={`routine-${routine.id}`}
                        className="flex min-h-[44px] min-w-0 flex-1 items-start gap-3 py-1"
                      >
                        <AnimatedCheck
                          id={`routine-${routine.id}`}
                          checked={done}
                          onChange={() => void handleToggleCheck(routine)}
                        />
                        <span className="min-w-0 flex-1">
                          <span
                            className={[
                              'block break-words font-medium',
                              done ? 'text-[var(--ink-muted)] line-through' : ''
                            ].join(' ')}
                          >
                            {displayTitle}
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
                            {showAlt && <span>Amalan pengganti Mode Haid</span>}
                            {routine.targetCount && (
                              <span className="tabular">
                                Progres: {countVal}/{routine.targetCount} {routine.targetUnit ?? ''}
                              </span>
                            )}
                            {streak > 0 && (
                              <span className="tabular inline-flex items-center gap-1 font-semibold text-[var(--sage)]">
                                <Flame size={13} weight="fill" aria-hidden="true" />
                                {streak} hari
                              </span>
                            )}
                          </span>
                        </span>
                      </label>

                      <div className="flex items-center gap-1.5">
                        {showAlt && <StatusTag tone="safe" showIcon={false}>Udzur</StatusTag>}

                        {routine.targetCount && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleAdjustCount(routine, -1)}
                              aria-label={`Kurangi hitungan ${displayTitle}`}
                              disabled={countVal <= 0}
                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--border-control)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
                            >
                              <Minus size={16} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleAdjustCount(routine, 1)}
                              aria-label={`Tambah hitungan ${displayTitle}`}
                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--border-control)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
                            >
                              <Plus size={16} aria-hidden="true" />
                            </button>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => void handleArchiveRoutine(routine)}
                          aria-label={`Hapus rutinitas ${routine.title}`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-transparent text-[var(--ink-muted)] hover:border-[var(--danger)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                        >
                          <Trash size={17} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </PaperCard>
    </div>
  );
}
