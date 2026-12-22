import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowsClockwise,
  CaretDown,
  CloudCheck,
  CloudSlash,
  House,
  List,
  SquaresFour,
  GearSix,
  Plus,
  Moon,
  Sun,
  Palette,
  SignIn
} from '@phosphor-icons/react';
import { useUiStore } from '@/stores/useUiStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSyncStore } from '@/stores/useSyncStore';
import { db } from '@/db/db';
import { useModules } from '@/modules/useModules';
import { assetUrl } from '@/utils/asset';
import { getModuleByPathname, isSubMenuActive } from '@/modules/registry';
import { MODULE_TONE_STYLES } from '@/modules/moduleTones';
import { ModuleIcon, SubMenuIcon } from '@/modules/ModuleIcon';

/**
 * Context-aware Tablet Rail & Desktop Sidebar:
 * - On Super App Home: shows Beranda + Active Module Launcher shortcuts + Katalog + Pengaturan.
 * - Inside an unlocked Module: transforms into THAT module's dedicated menu with a 1-click Return to Beranda & Module Switcher!
 */
export function SideNav() {
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const openBrandKit = useUiStore((s) => s.openBrandKit);
  const openModuleSwitcher = useUiStore((s) => s.openModuleSwitcher);
  const openSideDrawer = useUiStore((s) => s.openSideDrawer);
  const authUser = useAuthStore((s) => s.user);
  const syncStatus = useSyncStore((s) => s.status);

  const location = useLocation();
  const { activeModules, checkUnlocked } = useModules();

  const currentModule = getModuleByPathname(location.pathname);
  const inUnlockedModule = Boolean(currentModule && checkUnlocked(currentModule));

  const handleToggleTheme = async () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    await db.preferences.update('profile', { theme: next, updatedAt: Date.now() });
  };

  const linkClass = (active: boolean) =>
    [
      'relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-[var(--r-input)] border px-1 py-2 text-[0.66rem] leading-tight font-semibold no-underline transition-colors lg:min-h-[44px] lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-[0.88rem]',
      active
        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
        : 'border-transparent text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
    ].join(' ');

  return (
    <aside
      aria-label="Navigasi samping"
      className="sticky top-0 hidden h-[100dvh] w-[92px] shrink-0 flex-col justify-between overflow-y-auto border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-4 sm:flex lg:w-[260px] lg:px-4 lg:py-5"
    >
      <div>
        {/* Brand Header + Tablet Hamburger Drawer Trigger */}
        <div className="mb-4 flex flex-col items-center gap-2 text-center lg:flex-row lg:justify-between lg:gap-2 lg:px-1.5 lg:text-left">
          <div className="flex flex-col items-center gap-1.5 lg:flex-row lg:gap-3">
            <img
              src={assetUrl('icons/safa-icon.svg')}
              alt="Ikon Safa"
              width={40}
              height={40}
              fetchPriority="high"
              className="shrink-0"
            />
            <div className="hidden lg:block">
              <span className="font-display block text-[1.35rem] font-semibold leading-none tracking-[-0.02em]">
                Safa
              </span>
              <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                Ruang harian Muslimah
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={openSideDrawer}
            aria-label="Buka menu laci semua modul"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] lg:hidden"
          >
            <List size={19} weight="bold" aria-hidden="true" />
          </button>
        </div>

        {inUnlockedModule && currentModule ? (
          /* ================= DEDICATED MODULE SIDEBAR MENU ================= */
          <div>
            <Link
              to="/"
              className="mb-3 flex min-h-[42px] items-center justify-center gap-2 rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] no-underline hover:bg-[var(--bg-subtle)] lg:justify-start lg:px-3"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span className="hidden lg:inline">Kembali ke Beranda</span>
            </Link>

            <button
              type="button"
              onClick={openModuleSwitcher}
              aria-label={`Modul aktif ${currentModule.name}. Ketuk untuk pindah modul`}
              className={[
                'mb-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--r-btn)] border border-[var(--border-hairline)] bg-[var(--bg-arch)] px-2.5 py-2 text-left hover:border-[var(--accent)] lg:justify-between lg:px-3',
                MODULE_TONE_STYLES[currentModule.tileTone].barAccent
              ].join(' ')}
            >
              <span className="flex items-center gap-2.5 overflow-hidden">
                <span className={MODULE_TONE_STYLES[currentModule.tileTone].iconColor}>
                  <ModuleIcon iconKey={currentModule.iconKey} size={20} />
                </span>
                <span className="hidden truncate text-sm font-bold text-[var(--ink-primary)] lg:inline">
                  {currentModule.name}
                </span>
              </span>
              <CaretDown
                size={14}
                weight="bold"
                className="hidden shrink-0 text-[var(--ink-muted)] lg:inline"
                aria-hidden="true"
              />
            </button>

            <span className="hidden px-2.5 pb-1 pt-1 text-xs font-bold text-[var(--ink-muted)] lg:block">
              Menu {currentModule.shortLabel}
            </span>

            <nav aria-label={`Menu modul ${currentModule.name}`} className="flex flex-col gap-1">
              {currentModule.subMenus.map((sub) => {
                const active = isSubMenuActive(sub.route, location.pathname, location.search);
                return (
                  <Link
                    key={sub.route}
                    to={sub.route}
                    aria-current={active ? 'page' : undefined}
                    className={linkClass(active)}
                  >
                    <SubMenuIcon iconKey={sub.iconKey} size={20} active={active} />
                    <span className="truncate lg:inline">{sub.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="my-3 h-px bg-[var(--border-hairline)]" aria-hidden="true" />

            <button
              type="button"
              onClick={() =>
                openQuickAdd(
                  currentModule.id === 'rencana' ? 'tugas' : 'transaksi',
                  'expense'
                )
              }
              aria-label="Catat cepat transaksi atau rencana"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--r-btn)] border border-[var(--accent)] bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <Plus size={18} weight="bold" aria-hidden="true" />
              <span className="hidden lg:inline">Catat Cepat</span>
            </button>

            <div className="my-3 h-px bg-[var(--border-hairline)]" aria-hidden="true" />

            <span className="hidden px-2.5 pb-1 text-xs font-bold text-[var(--ink-muted)] lg:block">
              Semua Modul ({activeModules.length})
            </span>
            <nav aria-label="Daftar semua modul di samping kiri" className="flex flex-col gap-1">
              {activeModules.map((mod) => {
                const isCurrentMod = mod.id === currentModule.id;
                return (
                  <Link
                    key={mod.id}
                    to={mod.route}
                    aria-current={isCurrentMod ? 'page' : undefined}
                    className={linkClass(isCurrentMod)}
                  >
                    <ModuleIcon iconKey={mod.iconKey} size={19} className="shrink-0" />
                    <span className="truncate lg:inline">{mod.shortLabel}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        ) : (
          /* ================= SUPER APP HOME SIDEBAR ================= */
          <div>
            <button
              type="button"
              onClick={() => openQuickAdd('transaksi', 'expense')}
              aria-label="Catat cepat transaksi atau rencana"
              className="mb-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[var(--r-btn)] border border-[var(--accent)] bg-[var(--accent)] px-3 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <Plus size={20} weight="bold" aria-hidden="true" />
              <span className="hidden lg:inline">Catat Cepat</span>
            </button>

            <nav aria-label="Navigasi beranda aplikasi" className="flex flex-col gap-1">
              <NavLink to="/" end className={({ isActive }) => linkClass(isActive)}>
                {({ isActive }) => (
                  <>
                    <House size={20} weight={isActive ? 'duotone' : 'regular'} aria-hidden="true" />
                    <span>Beranda</span>
                  </>
                )}
              </NavLink>

              <NavLink to="/modul" className={({ isActive }) => linkClass(isActive)}>
                {({ isActive }) => (
                  <>
                    <SquaresFour
                      size={20}
                      weight={isActive ? 'duotone' : 'regular'}
                      aria-hidden="true"
                    />
                    <span>Katalog Modul</span>
                  </>
                )}
              </NavLink>

              <NavLink to="/ruang" className={({ isActive }) => linkClass(isActive)}>
                {({ isActive }) => (
                  <>
                    <GearSix
                      size={20}
                      weight={isActive ? 'duotone' : 'regular'}
                      aria-hidden="true"
                    />
                    <span>Pengaturan</span>
                  </>
                )}
              </NavLink>

              <span className="hidden px-2.5 pb-1 pt-3 text-xs font-bold text-[var(--ink-muted)] lg:block">
                Pintasan Modul ({activeModules.length})
              </span>
              <div className="my-1.5 h-px bg-[var(--border-hairline)] lg:hidden" aria-hidden="true" />

              {activeModules.map((mod) => (
                <NavLink key={mod.id} to={mod.route} className={({ isActive }) => linkClass(isActive)}>
                  {() => (
                    <>
                      <ModuleIcon iconKey={mod.iconKey} size={20} className="shrink-0" />
                      <span className="truncate lg:inline">{mod.shortLabel}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>
        )}
      </div>

      {/* Footer Utilities */}
      <div className="mt-4 flex flex-col gap-2 border-t border-[var(--border-hairline)] pt-3">
        <Link
          to={authUser ? '/ruang' : '/masuk'}
          aria-label={authUser ? 'Akun Safa terhubung dan sinkronisasi cloud' : 'Masuk atau daftar akun Safa'}
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs font-semibold text-[var(--ink-primary)] no-underline hover:bg-[var(--bg-subtle)] lg:justify-start lg:px-3"
        >
          {authUser ? (
            syncStatus === 'syncing' ? (
              <ArrowsClockwise size={18} className="animate-spin text-[var(--accent)]" aria-hidden="true" />
            ) : syncStatus === 'offline' ? (
              <CloudSlash size={18} className="text-[var(--warning)]" aria-hidden="true" />
            ) : (
              <CloudCheck size={18} weight="duotone" className="text-[var(--sage)]" aria-hidden="true" />
            )
          ) : (
            <SignIn size={18} aria-hidden="true" />
          )}
          <span className="hidden truncate lg:inline">
            {authUser
              ? syncStatus === 'syncing'
                ? 'Menyinkronkan...'
                : syncStatus === 'offline'
                  ? 'Mode Offline'
                  : 'Cloud Tersinkron'
              : 'Masuk / Daftar'}
          </span>
        </Link>
        <button
          type="button"
          onClick={openBrandKit}
          aria-label="Buka Kit Merek Safa"
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] lg:justify-start lg:px-3"
        >
          <Palette size={18} aria-hidden="true" />
          <span className="hidden lg:inline">Kit Merek</span>
        </button>
        <button
          type="button"
          onClick={handleToggleTheme}
          aria-label={theme === 'light' ? 'Ubah ke tema Malam Teduh' : 'Ubah ke tema Kertas Hangat'}
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] lg:justify-start lg:px-3"
        >
          {theme === 'light' ? (
            <Moon size={18} aria-hidden="true" />
          ) : (
            <Sun size={18} aria-hidden="true" />
          )}
          <span className="hidden lg:inline">
            {theme === 'light' ? 'Malam Teduh' : 'Kertas Hangat'}
          </span>
        </button>
      </div>
    </aside>
  );
}
