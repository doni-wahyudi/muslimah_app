import { useNavigate } from 'react-router-dom';
import { LockSimple, SquaresFour } from '@phosphor-icons/react';
import { PaperCard } from '@/components/ui/Card';
import { useModules } from '@/modules/useModules';
import { ModuleIcon } from '@/modules/ModuleIcon';
import type { SafaModuleDefinition } from '@/modules/registry';

const TILE_TONE_CLASSES: Record<SafaModuleDefinition['tileTone'], string> = {
  sage: 'bg-[var(--sage-soft)] text-[var(--sage)] border-[var(--sage)]/25',
  accent: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/25',
  warm: 'bg-[var(--warning-soft)] text-[var(--warning)] border-[var(--warning)]/25',
  neutral: 'bg-[var(--bg-subtle)] text-[var(--ink-muted)] border-[var(--border-hairline)]'
};

/**
 * Super-App Home Screen Icon Launcher:
 * One clear, tactile rounded-squircle icon tile per module right on Beranda,
 * tapping any icon enters that module with its own dedicated bottom/side menu.
 */
export function ModuleLauncherGrid() {
  const navigate = useNavigate();
  const { allModules, checkUnlocked, checkEnabled } = useModules();

  // Show all ready modules (7 modules + Lainnya = 8 neat tiles in a 4x2 mobile grid)
  const launcherModules = allModules.filter(
    (m) => m.availability === 'ready' && (checkEnabled(m) || !checkUnlocked(m))
  );

  // Fill remaining slots up to 7 only if user hid some modules
  const upcomingCount = Math.max(0, 7 - launcherModules.length);
  const upcomingPreview = allModules
    .filter((m) => m.availability === 'coming_soon')
    .slice(0, upcomingCount);

  return (
    <PaperCard className="mb-4 p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display m-0 text-[1.06rem] font-semibold">Layanan &amp; Modul Safa</h2>
          <span className="text-xs text-[var(--ink-muted)]">
            Ketuk ikon untuk masuk ke menu khusus tiap modul
          </span>
        </div>
        <button
          type="button"
          onClick={() => navigate('/modul')}
          className="min-h-[36px] rounded-[var(--r-tag)] border-0 bg-transparent px-2 text-xs font-semibold text-[var(--accent)] underline underline-offset-2 hover:bg-[var(--accent-soft)]"
        >
          Semua Modul
        </button>
      </div>

      <div
        role="navigation"
        aria-label="Ikon peluncur modul Safa"
        className="grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6 md:grid-cols-8"
      >
        {launcherModules.map((mod) => {
          const unlocked = checkUnlocked(mod);
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => navigate(mod.route)}
              aria-label={
                unlocked
                  ? `Buka modul ${mod.name}`
                  : `Pratinjau modul terkunci ${mod.name}`
              }
              className="group flex flex-col items-center gap-1.5 rounded-[var(--r-btn)] border-0 bg-transparent p-1.5 text-center transition-colors hover:bg-[var(--bg-canvas)]"
            >
              <span
                className={[
                  'relative inline-flex h-[54px] w-[54px] items-center justify-center rounded-[16px] border transition-transform duration-150 group-hover:-translate-y-0.5 group-active:scale-95',
                  unlocked
                    ? TILE_TONE_CLASSES[mod.tileTone]
                    : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]'
                ].join(' ')}
              >
                <ModuleIcon iconKey={mod.iconKey} size={25} />
                {!unlocked && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1 -right-1 inline-flex h-5 w-5 items-center justify-center rounded-full border border-[var(--bg-surface)] bg-[var(--warning)] text-[var(--accent-ink)]"
                  >
                    <LockSimple size={11} weight="bold" />
                  </span>
                )}
              </span>
              <span className="max-w-full truncate text-[0.76rem] font-semibold leading-tight text-[var(--ink-primary)]">
                {mod.shortLabel}
              </span>
            </button>
          );
        })}

        {upcomingPreview.map((mod) => (
          <button
            key={mod.id}
            type="button"
            onClick={() => navigate('/modul')}
            aria-label={`Lihat rencana modul ${mod.name} (Segera hadir)`}
            className="group flex flex-col items-center gap-1.5 rounded-[var(--r-btn)] border-0 bg-transparent p-1.5 text-center opacity-75 transition-opacity hover:opacity-100"
          >
            <span className="relative inline-flex h-[54px] w-[54px] items-center justify-center rounded-[16px] border border-dashed border-[var(--border-control)] bg-[var(--bg-canvas)] text-[var(--ink-muted)]">
              <ModuleIcon iconKey={mod.iconKey} size={24} />
              <span
                aria-hidden="true"
                className="absolute -bottom-1 rounded bg-[var(--bg-subtle)] px-1 text-[0.6rem] font-bold text-[var(--ink-muted)]"
              >
                Segera
              </span>
            </span>
            <span className="max-w-full truncate text-[0.76rem] font-medium leading-tight text-[var(--ink-muted)]">
              {mod.shortLabel}
            </span>
          </button>
        ))}

        {/* Katalog / Semua Modul Tile */}
        <button
          type="button"
          onClick={() => navigate('/modul')}
          aria-label="Buka Katalog Semua Modul Safa"
          className="group flex flex-col items-center gap-1.5 rounded-[var(--r-btn)] border-0 bg-transparent p-1.5 text-center transition-colors hover:bg-[var(--bg-canvas)]"
        >
          <span className="inline-flex h-[54px] w-[54px] items-center justify-center rounded-[16px] border border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:border-[var(--accent)] group-hover:text-[var(--accent)] group-active:scale-95">
            <SquaresFour size={24} weight="duotone" aria-hidden="true" />
          </span>
          <span className="max-w-full truncate text-[0.76rem] font-semibold leading-tight text-[var(--ink-primary)]">
            Lainnya
          </span>
        </button>
      </div>
    </PaperCard>
  );
}
