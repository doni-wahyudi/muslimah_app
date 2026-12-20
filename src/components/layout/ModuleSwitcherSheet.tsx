import { useLocation, useNavigate } from 'react-router-dom';
import { LockSimple, SquaresFour, ArrowRight } from '@phosphor-icons/react';
import { ModalSheet } from '@/components/ui/ModalSheet';
import { StatusTag } from '@/components/ui/StatusTag';
import { Button } from '@/components/ui/Button';
import { useUiStore } from '@/stores/useUiStore';
import { useModules } from '@/modules/useModules';
import { ModuleIcon } from '@/modules/ModuleIcon';

export function ModuleSwitcherSheet() {
  const open = useUiStore((s) => s.moduleSwitcherOpen);
  const close = useUiStore((s) => s.closeModuleSwitcher);
  const navigate = useNavigate();
  const location = useLocation();
  const { allModules, activeModules, checkUnlocked } = useModules();

  const lockedReady = allModules.filter(
    (m) => m.availability === 'ready' && !checkUnlocked(m)
  );

  const handleGo = (route: string) => {
    close();
    navigate(route);
  };

  return (
    <ModalSheet
      open={open}
      onClose={close}
      title="Pindah Modul Safa"
      maxWidthClass="max-w-[580px]"
    >
      <p className="mb-3 mt-0 text-sm text-[var(--ink-muted)]">
        Pilih modul aktif untuk langsung masuk ke ruang kerjanya, atau buka Katalog untuk mengatur
        modul dan menu bawah.
      </p>

      <div className="mb-4 space-y-2">
        {activeModules.map((mod) => {
          const isCurrent = location.pathname.startsWith(mod.route);
          return (
            <div
              key={mod.id}
              className={[
                'rounded-[var(--r-card)] border p-3 transition-colors',
                isCurrent
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'
              ].join(' ')}
            >
              <button
                type="button"
                onClick={() => handleGo(mod.route)}
                className="flex min-h-[44px] w-full items-center justify-between gap-3 border-0 bg-transparent p-0 text-left"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={[
                      'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--r-input)]',
                      isCurrent
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'bg-[var(--bg-surface)] text-[var(--sage)] border border-[var(--border-hairline)]'
                    ].join(' ')}
                  >
                    <ModuleIcon iconKey={mod.iconKey} size={20} />
                  </span>
                  <div>
                    <span className="block font-semibold text-[var(--ink-primary)]">
                      {mod.name}
                    </span>
                    <span className="block text-xs text-[var(--ink-muted)]">{mod.tagline}</span>
                  </div>
                </div>
                {isCurrent ? (
                  <StatusTag tone="safe" showIcon={false}>
                    Sedang dibuka
                  </StatusTag>
                ) : (
                  <ArrowRight size={18} className="shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                )}
              </button>

              {mod.subMenus.length > 1 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[var(--border-hairline)] pt-2.5">
                  {mod.subMenus.map((sub) => (
                    <button
                      key={sub.route}
                      type="button"
                      onClick={() => handleGo(sub.route)}
                      className="min-h-[34px] rounded-[var(--r-tag)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {lockedReady.length > 0 && (
        <div className="mb-4">
          <span className="mb-2 block text-xs font-bold text-[var(--ink-muted)]">
            Tersedia untuk Dibuka ({lockedReady.length})
          </span>
          <div className="space-y-1.5">
            {lockedReady.map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => handleGo(mod.route)}
                className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-[var(--r-btn)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-left hover:border-[var(--accent)]"
              >
                <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
                  <LockSimple size={16} className="text-[var(--ink-muted)]" aria-hidden="true" />
                  <span>{mod.name}</span>
                </span>
                <StatusTag tone="warn" showIcon={false}>
                  Terkunci
                </StatusTag>
              </button>
            ))}
          </div>
        </div>
      )}

      <Button variant="secondary" fullWidth onClick={() => handleGo('/modul')}>
        <SquaresFour size={18} aria-hidden="true" />
        <span>Buka Katalog &amp; Pengaturan Modul</span>
      </Button>
    </ModalSheet>
  );
}
