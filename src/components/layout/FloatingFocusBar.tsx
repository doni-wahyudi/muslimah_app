import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Pause, Play, Timer } from '@phosphor-icons/react';
import { useUiStore } from '@/stores/useUiStore';
import { db } from '@/db/db';
import { createId } from '@/utils/id';
import { toDateKey } from '@/utils/date';

export function FloatingFocusBar() {
  const focusTimer = useUiStore((s) => s.focusTimer);
  const tickFocus = useUiStore((s) => s.tickFocus);
  const pauseFocus = useUiStore((s) => s.pauseFocus);
  const startFocus = useUiStore((s) => s.startFocus);
  const pushToast = useUiStore((s) => s.pushToast);

  const location = useLocation();
  const navigate = useNavigate();

  // Single global 1-second timer loop while running
  useEffect(() => {
    if (!focusTimer.running) return;
    const interval = window.setInterval(() => {
      const result = tickFocus();
      if (result.completedMode) {
        const now = Date.now();
        void db.focusSessions.add({
          id: createId(),
          dateKey: toDateKey(),
          durationMinutes: result.durationMinutes,
          mode: result.completedMode,
          label: result.label || 'Sesi fokus harian',
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          syncStatus: 'local'
        });
        pushToast(
          result.completedMode === 'focus'
            ? `Alhamdulillah, sesi fokus ${result.durationMinutes} menit selesai.`
            : 'Waktu istirahat selesai. Siap lanjut bila sudah nyaman.',
          'success'
        );
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [focusTimer.running, tickFocus, pushToast]);

  const isOnRencana = location.pathname.startsWith('/rencana');
  const fullDurationSec =
    (focusTimer.mode === 'focus' ? focusTimer.focusMinutes : focusTimer.breakMinutes) * 60;
  const isInProgress = focusTimer.running || focusTimer.remainingSec < fullDurationSec;

  if (!isInProgress || isOnRencana) return null;

  const mins = String(Math.floor(focusTimer.remainingSec / 60)).padStart(2, '0');
  const secs = String(focusTimer.remainingSec % 60).padStart(2, '0');

  return (
    <div
      role="region"
      aria-label="Pemutar mini Timer Fokus"
      className="fixed bottom-[calc(74px+env(safe-area-inset-bottom,0px))] right-4 z-30 flex items-center gap-3 rounded-[var(--r-card)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 py-2 shadow-[var(--shadow-float)] sm:bottom-5 sm:right-6"
    >
      <button
        type="button"
        onClick={() => navigate('/rencana?tab=fokus')}
        className="flex min-h-[44px] items-center gap-2 border-0 bg-transparent p-0 text-left"
      >
        <Timer size={20} weight="duotone" className="text-[var(--accent)]" aria-hidden="true" />
        <div>
          <span className="block text-xs text-[var(--ink-muted)]">
            {focusTimer.mode === 'focus' ? 'Fokus berjalan' : 'Istirahat'}
          </span>
          <span className="font-display tabular text-base font-semibold">
            {mins}:{secs}
          </span>
        </div>
      </button>

      <button
        type="button"
        onClick={focusTimer.running ? pauseFocus : startFocus}
        aria-label={focusTimer.running ? 'Jeda timer fokus' : 'Lanjutkan timer fokus'}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
      >
        {focusTimer.running ? (
          <Pause size={18} weight="bold" aria-hidden="true" />
        ) : (
          <Play size={18} weight="bold" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
