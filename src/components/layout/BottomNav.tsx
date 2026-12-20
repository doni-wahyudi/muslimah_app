import { Link, NavLink, useLocation } from 'react-router-dom';
import { GearSix, House, Plus, SquaresFour } from '@phosphor-icons/react';
import { useUiStore } from '@/stores/useUiStore';
import { useModules } from '@/modules/useModules';
import { getModuleByPathname, isSubMenuActive } from '@/modules/registry';
import { SubMenuIcon } from '@/modules/ModuleIcon';

/**
 * Context-aware Mobile Bottom Navigation:
 * - On Super App Home (/, /modul, /ruang): shows Super App Home Dock (Beranda, Katalog, Catat, Pengaturan).
 * - Inside any unlocked Module: transforms into THAT module's own dedicated menu!
 */
export function BottomNav() {
  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const location = useLocation();
  const { checkUnlocked } = useModules();

  const currentModule = getModuleByPathname(location.pathname);
  const inUnlockedModule = Boolean(currentModule && checkUnlocked(currentModule));

  if (inUnlockedModule && currentModule && currentModule.subMenus.length > 0) {
    const mobileItems = currentModule.subMenus.filter((m) => m.showInMobileBar !== false);
    const gridColsClass =
      mobileItems.length <= 2
        ? 'grid-cols-2'
        : mobileItems.length === 3
          ? 'grid-cols-3'
          : mobileItems.length === 4
            ? 'grid-cols-4'
            : 'grid-cols-5';

    return (
      <nav
        aria-label={`Menu modul ${currentModule.name}`}
        className="bottom-nav-safe fixed inset-x-0 bottom-0 z-40 flex items-center gap-1 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-bar)] sm:hidden"
      >
        <Link
          to="/"
          aria-label="Pulang ke Beranda Safa"
          className="flex min-h-[52px] w-[52px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-[var(--r-input)] border-r border-[var(--border-hairline)] pr-1 text-[0.68rem] font-semibold text-[var(--ink-muted)] no-underline transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
        >
          <House size={19} weight="regular" aria-hidden="true" />
          <span>Beranda</span>
        </Link>

        <div className={`grid min-w-0 flex-1 ${gridColsClass} items-center gap-1`}>
          {mobileItems.map((sub) => {
            const active = isSubMenuActive(sub.route, location.pathname, location.search);
            return (
              <Link
                key={sub.route}
                to={sub.route}
                aria-current={active ? 'page' : undefined}
                className={[
                  'relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[var(--r-input)] px-1 py-1 text-[0.72rem] font-semibold no-underline transition-colors',
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]'
                ].join(' ')}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0.5 h-[3px] w-6 rounded-full bg-[var(--accent)]"
                  />
                )}
                <SubMenuIcon iconKey={sub.iconKey} size={20} active={active} />
                <span className="max-w-full truncate">{sub.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    );
  }

  // Super App Home Dock
  return (
    <nav
      aria-label="Navigasi beranda super app"
      className="bottom-nav-safe fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 items-center gap-1 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-bar)] sm:hidden"
    >
      <NavLink
        to="/"
        end
        className={({ isActive }) =>
          [
            'relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[var(--r-input)] px-1 py-1 text-[0.73rem] font-semibold no-underline transition-colors',
            isActive
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]'
          ].join(' ')
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute top-0.5 h-[3px] w-6 rounded-full bg-[var(--accent)]"
              />
            )}
            <House size={21} weight={isActive ? 'duotone' : 'regular'} aria-hidden="true" />
            <span>Beranda</span>
          </>
        )}
      </NavLink>

      <NavLink
        to="/modul"
        className={({ isActive }) =>
          [
            'relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[var(--r-input)] px-1 py-1 text-[0.73rem] font-semibold no-underline transition-colors',
            isActive
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]'
          ].join(' ')
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute top-0.5 h-[3px] w-6 rounded-full bg-[var(--accent)]"
              />
            )}
            <SquaresFour size={21} weight={isActive ? 'duotone' : 'regular'} aria-hidden="true" />
            <span>Katalog</span>
          </>
        )}
      </NavLink>

      <button
        type="button"
        onClick={() => openQuickAdd('transaksi', 'expense')}
        aria-label="Catat cepat transaksi atau rencana"
        className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[var(--r-input)] border-0 bg-[var(--accent)] px-1 py-1 text-[0.73rem] font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] active:scale-95"
      >
        <Plus size={20} weight="bold" aria-hidden="true" />
        <span>Catat</span>
      </button>

      <NavLink
        to="/ruang"
        className={({ isActive }) =>
          [
            'relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[var(--r-input)] px-1 py-1 text-[0.73rem] font-semibold no-underline transition-colors',
            isActive
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]'
          ].join(' ')
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute top-0.5 h-[3px] w-6 rounded-full bg-[var(--accent)]"
              />
            )}
            <GearSix size={21} weight={isActive ? 'duotone' : 'regular'} aria-hidden="true" />
            <span>Pengaturan</span>
          </>
        )}
      </NavLink>
    </nav>
  );
}
