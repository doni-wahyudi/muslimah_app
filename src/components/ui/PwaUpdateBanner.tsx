import { ArrowsClockwise, X } from '@phosphor-icons/react';
import { Button } from './Button';
import { usePwaUpdateStore } from '@/stores/usePwaUpdateStore';
import { applyPwaUpdate, dismissPwaUpdate } from '@/services/pwaUpdateService';

/**
 * Floating PWA update notification banner shown whenever a new Service Worker
 * version has finished installing and is waiting to refresh the app.
 */
export function PwaUpdateBanner() {
  const needRefresh = usePwaUpdateStore((s) => s.needRefresh);
  const dismissed = usePwaUpdateStore((s) => s.dismissed);
  const updating = usePwaUpdateStore((s) => s.updating);

  if (!needRefresh || dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Notifikasi pembaruan aplikasi Safa"
      className="safa-sheet-enter fixed inset-x-3 bottom-[78px] z-50 mx-auto max-w-[420px] rounded-[var(--r-card)] border border-[var(--sage)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-float)] sm:bottom-5 sm:left-auto sm:right-5 sm:mx-0"
    >
      <div className="flex items-start gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--sage-soft)] text-[var(--sage)]">
          <ArrowsClockwise
            size={21}
            weight="bold"
            className={updating ? 'animate-spin' : ''}
            aria-hidden="true"
          />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-display m-0 text-[1rem] font-semibold leading-snug text-[var(--ink-primary)]">
              Pembaruan Safa Tersedia
            </h2>
            <button
              type="button"
              onClick={dismissPwaUpdate}
              aria-label="Tutup notifikasi pembaruan"
              className="-mr-1.5 -mt-1.5 inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[var(--r-tag)] text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
            >
              <X size={17} aria-hidden="true" />
            </button>
          </div>
          <p className="mb-3 mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
            Versi terbaru Safa sudah siap. Muat ulang sekarang agar fitur dan perbaikan terbaru
            langsung aktif.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              onClick={() => void applyPwaUpdate()}
              disabled={updating}
              className="flex-1 sm:flex-none"
            >
              <ArrowsClockwise
                size={16}
                weight="bold"
                className={updating ? 'animate-spin' : ''}
                aria-hidden="true"
              />
              <span>{updating ? 'Memuat ulang...' : 'Muat Ulang & Perbarui'}</span>
            </Button>
            <Button variant="secondary" onClick={dismissPwaUpdate} disabled={updating}>
              Nanti
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
