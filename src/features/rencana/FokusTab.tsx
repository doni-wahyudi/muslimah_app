import { useLiveQuery } from 'dexie-react-hooks';
import { Pause, Play, ArrowCounterClockwise, ArrowsLeftRight } from '@phosphor-icons/react';
import { db } from '@/db/db';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { useUiStore } from '@/stores/useUiStore';
import { toDateKey } from '@/utils/date';

const PRESETS = [
  { label: '15 / 3 mnt', focus: 15, breakMins: 3 },
  { label: '25 / 5 mnt', focus: 25, breakMins: 5 },
  { label: '45 / 10 mnt', focus: 45, breakMins: 10 }
];

export function FokusTab() {
  const focusTimer = useUiStore((s) => s.focusTimer);
  const startFocus = useUiStore((s) => s.startFocus);
  const pauseFocus = useUiStore((s) => s.pauseFocus);
  const resetFocus = useUiStore((s) => s.resetFocus);
  const setFocusPreset = useUiStore((s) => s.setFocusPreset);
  const switchFocusMode = useUiStore((s) => s.switchFocusMode);
  const setFocusLabel = useUiStore((s) => s.setFocusLabel);

  const todayKey = toDateKey();
  const todaySessions = useLiveQuery(
    () =>
      db.focusSessions
        .where('dateKey')
        .equals(todayKey)
        .filter((s) => s.deletedAt === null)
        .reverse()
        .toArray(),
    [todayKey]
  );

  const mins = String(Math.floor(focusTimer.remainingSec / 60)).padStart(2, '0');
  const secs = String(focusTimer.remainingSec % 60).padStart(2, '0');
  const totalSec =
    (focusTimer.mode === 'focus' ? focusTimer.focusMinutes : focusTimer.breakMinutes) * 60;
  const progressRatio = totalSec > 0 ? focusTimer.remainingSec / totalSec : 1;
  const ringRadius = 78;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);

  const completedFocusSessions = (todaySessions ?? []).filter((s) => s.mode === 'focus');
  const totalFocusMins = completedFocusSessions.reduce((sum, s) => sum + s.durationMinutes, 0);

  return (
    <div className="safa-page-enter grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start">
      <PaperCard>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display m-0 text-[1.08rem] font-semibold">
            Sesi Fokus Tanpa Gangguan
          </h2>
          <StatusTag tone={focusTimer.mode === 'focus' ? 'safe' : 'warn'}>
            {focusTimer.mode === 'focus'
              ? `Fokus ${focusTimer.focusMinutes} menit`
              : `Istirahat ${focusTimer.breakMinutes} menit`}
          </StatusTag>
        </div>

        <FormField id="focus-session-label" label="Tugas yang sedang dikerjakan">
          <input
            id="focus-session-label"
            type="text"
            className={INPUT_CLASS}
            value={focusTimer.label}
            onChange={(e) => setFocusLabel(e.target.value)}
            placeholder="Contoh: Menghafal 5 ayat atau merapikan catatan"
          />
        </FormField>

        <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Pilih durasi sesi">
          {PRESETS.map((p) => {
            const selected =
              focusTimer.focusMinutes === p.focus && focusTimer.breakMinutes === p.breakMins;
            return (
              <button
                key={p.label}
                type="button"
                aria-pressed={selected}
                onClick={() => setFocusPreset(p.focus, p.breakMins)}
                className={[
                  'min-h-[44px] rounded-[var(--r-input)] border px-3 py-1.5 text-xs font-semibold',
                  selected
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                ].join(' ')}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Calm circular SVG progress ring (pauses immediately when user clicks Jeda) */}
        <div className="relative mx-auto my-5 flex h-[184px] w-[184px] items-center justify-center">
          <svg
            width="184"
            height="184"
            viewBox="0 0 184 184"
            className="-rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="92"
              cy="92"
              r={ringRadius}
              fill="none"
              stroke="var(--bg-subtle)"
              strokeWidth="7"
            />
            <circle
              cx="92"
              cy="92"
              r={ringRadius}
              fill="none"
              stroke={focusTimer.mode === 'focus' ? 'var(--sage)' : 'var(--warning)'}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              style={{ transition: 'stroke-dashoffset 300ms linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              aria-live="off"
              className="font-display tabular text-[2.35rem] font-semibold leading-none tracking-wide"
            >
              {mins}:{secs}
            </span>
            <span className="mt-1.5 text-xs font-medium text-[var(--ink-muted)]">
              {focusTimer.running ? 'Sedang berjalan' : 'Siap dimulai'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2.5">
          {!focusTimer.running ? (
            <Button variant="primary" onClick={startFocus}>
              <Play size={18} weight="bold" aria-hidden="true" />
              <span>Mulai {focusTimer.mode === 'focus' ? 'Fokus' : 'Istirahat'}</span>
            </Button>
          ) : (
            <Button variant="primary" onClick={pauseFocus}>
              <Pause size={18} weight="bold" aria-hidden="true" />
              <span>Jeda</span>
            </Button>
          )}
          <Button variant="secondary" onClick={resetFocus}>
            <ArrowCounterClockwise size={18} aria-hidden="true" />
            <span>Atur Ulang</span>
          </Button>
          <Button variant="secondary" onClick={switchFocusMode}>
            <ArrowsLeftRight size={18} aria-hidden="true" />
            <span>
              {focusTimer.mode === 'focus'
                ? `Istirahat ${focusTimer.breakMinutes} Menit`
                : `Fokus ${focusTimer.focusMinutes} Menit`}
            </span>
          </Button>
        </div>
      </PaperCard>

      <PaperCard>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display m-0 text-[1.08rem] font-semibold">Catatan Fokus Hari Ini</h2>
          <span className="tabular text-sm font-semibold text-[var(--sage)]">
            {totalFocusMins} menit
          </span>
        </div>

        {completedFocusSessions.length === 0 ? (
          <p className="m-0 text-sm text-[var(--ink-muted)]">
            Belum ada sesi fokus yang selesai hari ini. Sesi yang selesai otomatis tercatat di sini.
          </p>
        ) : (
          <ul className="ruled-list">
            {completedFocusSessions.map((session) => (
              <li
                key={session.id}
                className="ruled-item flex items-center justify-between gap-2 py-2.5"
              >
                <span className="font-medium">{session.label}</span>
                <span className="tabular text-xs font-semibold text-[var(--sage)]">
                  {session.durationMinutes} mnt
                </span>
              </li>
            ))}
          </ul>
        )}
      </PaperCard>
    </div>
  );
}
