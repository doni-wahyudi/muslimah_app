import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CaretLeft, CaretRight, Plus, Flag, Trash } from '@phosphor-icons/react';
import { AnimatedCheck } from '@/components/ui/AnimatedCheck';
import { db } from '@/db/db';
import { ROUTINE_ZONES, type PlanTask } from '@/db/types';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { EmptyState, LoadingSkeleton } from '@/components/ui/StateViews';
import { useUiStore } from '@/stores/useUiStore';
import { addDaysToKey, formatDateShortIndo, getWeekDates, toDateKey } from '@/utils/date';

export function MingguanTab() {
  const todayKey = toDateKey();
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const pushToast = useUiStore((s) => s.pushToast);

  const weekDays = getWeekDates(selectedDateKey);
  const weekStart = weekDays[0].dateKey;
  const weekEnd = weekDays[6].dateKey;

  const weekTasks = useLiveQuery(
    () =>
      db.tasks
        .where('dateKey')
        .between(weekStart, weekEnd, true, true)
        .filter((t) => t.deletedAt === null)
        .toArray(),
    [weekStart, weekEnd]
  );

  if (weekTasks === undefined) {
    return <LoadingSkeleton label="Memuat agenda pekan ini..." />;
  }

  const tasksByDay = new Map<string, PlanTask[]>();
  for (const t of weekTasks) {
    const arr = tasksByDay.get(t.dateKey) ?? [];
    arr.push(t);
    tasksByDay.set(t.dateKey, arr);
  }

  const selectedTasks = [...(tasksByDay.get(selectedDateKey) ?? [])].sort(
    (a, b) => Number(b.isPriority) - Number(a.isPriority) || a.createdAt - b.createdAt
  );

  const zoneLabelMap = Object.fromEntries(ROUTINE_ZONES.map((z) => [z.id, z.label]));

  const toggleCompleted = async (task: PlanTask) => {
    await db.tasks.update(task.id, {
      completed: !task.completed,
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
  };

  const togglePriority = async (task: PlanTask) => {
    await db.tasks.update(task.id, {
      isPriority: !task.isPriority,
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
  };

  const deleteTask = async (task: PlanTask) => {
    await db.tasks.update(task.id, {
      deletedAt: Date.now(),
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
    pushToast(`Tugas "${task.title}" dihapus.`);
  };

  return (
    <PaperCard className="safa-page-enter">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display m-0 text-[1.08rem] font-semibold">
            Pekan {formatDateShortIndo(weekStart)} s.d. {formatDateShortIndo(weekEnd)}
          </h2>
          <span className="text-xs text-[var(--ink-muted)]">
            Ketuk hari untuk melihat atau menambahkan agenda
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedDateKey(addDaysToKey(selectedDateKey, -7))}
            aria-label="Pekan sebelumnya"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--border-control)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
          >
            <CaretLeft size={18} aria-hidden="true" />
          </button>
          <Button variant="secondary" onClick={() => setSelectedDateKey(todayKey)}>
            Hari Ini
          </Button>
          <button
            type="button"
            onClick={() => setSelectedDateKey(addDaysToKey(selectedDateKey, 7))}
            aria-label="Pekan berikutnya"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--border-control)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
          >
            <CaretRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 7-day strip */}
      <div
        role="group"
        aria-label="Pilih hari dalam pekan"
        className="mb-4 grid grid-cols-7 gap-1.5"
      >
        {weekDays.map((day) => {
          const isSelected = day.dateKey === selectedDateKey;
          const count = tasksByDay.get(day.dateKey)?.length ?? 0;
          return (
            <button
              key={day.dateKey}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedDateKey(day.dateKey)}
              className={[
                'flex min-h-[56px] flex-col items-center justify-center rounded-[var(--r-input)] border px-1 py-1.5 text-xs font-semibold transition-colors',
                isSelected
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : day.isToday
                    ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--ink-primary)]'
                    : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]'
              ].join(' ')}
            >
              <span>{day.dayShort}</span>
              <span className="tabular text-sm">{day.dayNumber}</span>
              <span className="tabular text-[0.68rem] opacity-80">
                {count > 0 ? `${count} item` : '-'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Day Tasks */}
      {selectedTasks.length === 0 ? (
        <EmptyState
          title={`Belum ada agenda untuk ${formatDateShortIndo(selectedDateKey)}`}
          description="Tambahkan rencana tugas atau agenda harian untuk menjaga langkah tetap terarah."
          actionLabel="Tambah Tugas"
          onAction={() => openQuickAdd('tugas')}
        />
      ) : (
        <>
          <ul className="ruled-list">
            {selectedTasks.map((task) => (
              <li
                key={task.id}
                className="ruled-item flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <label
                  htmlFor={`week-task-${task.id}`}
                  className="flex min-h-[44px] min-w-0 flex-1 items-start gap-3 py-1"
                >
                  <AnimatedCheck
                    id={`week-task-${task.id}`}
                    checked={task.completed}
                    onChange={() => void toggleCompleted(task)}
                  />
                  <span className="min-w-0 flex-1">
                    <span
                      className={[
                        'block break-words font-medium',
                        task.completed ? 'text-[var(--ink-muted)] line-through' : ''
                      ].join(' ')}
                    >
                      {task.title}
                    </span>
                    <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                      {zoneLabelMap[task.zone] ?? task.zone}
                    </span>
                  </span>
                </label>

                <div className="flex items-center gap-1.5">
                  {task.isPriority && <StatusTag tone="warn" showIcon={false}>Prioritas</StatusTag>}
                  <button
                    type="button"
                    onClick={() => void togglePriority(task)}
                    aria-label={
                      task.isPriority
                        ? `Hapus tanda prioritas untuk ${task.title}`
                        : `Tandai prioritas untuk ${task.title}`
                    }
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <Flag
                      size={17}
                      weight={task.isPriority ? 'fill' : 'regular'}
                      className={task.isPriority ? 'text-[var(--warning)]' : ''}
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteTask(task)}
                    aria-label={`Hapus tugas ${task.title}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-transparent text-[var(--ink-muted)] hover:border-[var(--danger)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                  >
                    <Trash size={17} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-4">
            <Button variant="secondary" onClick={() => openQuickAdd('tugas')}>
              <Plus size={18} aria-hidden="true" />
              <span>Tambah Agenda</span>
            </Button>
          </div>
        </>
      )}
    </PaperCard>
  );
}
