import { useUiStore } from '@/stores/useUiStore';

export function ToastHost() {
  const toasts = useUiStore((s) => s.toasts);
  const dismissToast = useUiStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-[calc(82px+env(safe-area-inset-bottom,0px))] left-1/2 z-[120] flex w-[calc(100vw-32px)] max-w-[440px] -translate-x-1/2 flex-col gap-2 sm:bottom-6"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-auto flex items-center justify-between gap-3 rounded-[var(--r-btn)] bg-[var(--ink-primary)] px-4 py-3 text-sm font-semibold text-[var(--bg-surface)] shadow-[var(--shadow-float)]"
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Tutup pemberitahuan"
            className="min-h-[32px] rounded px-2 text-xs underline underline-offset-2"
          >
            Tutup
          </button>
        </div>
      ))}
    </div>
  );
}
