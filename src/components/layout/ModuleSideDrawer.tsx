import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowsClockwise,
  CloudCheck,
  CloudSlash,
  GearSix,
  House,
  LockSimple,
  Moon,
  Palette,
  Plus,
  SignIn,
  SquaresFour,
  Sun,
  X
} from '@phosphor-icons/react';
import { db } from '@/db/db';
import { useUiStore } from '@/stores/useUiStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSyncStore } from '@/stores/useSyncStore';
import { useModules } from '@/modules/useModules';
import { getModuleByPathname, isSubMenuActive } from '@/modules/registry';
import { MODULE_TONE_STYLES } from '@/modules/moduleTones';
import { ModuleIcon, SubMenuIcon } from '@/modules/ModuleIcon';
import { assetUrl } from '@/utils/asset';

const EDGE_SWIPE_ZONE_PX = 36;
const OPEN_SWIPE_THRESHOLD_PX = 52;
const CLOSE_SWIPE_THRESHOLD_PX = 56;

/**
 * Swipeable Left Side Menu Drawer:
 * - Opens via Hamburger icon button OR swiping right from the left edge of the screen.
 * - Closes via backdrop tap, X button, Escape key, route change, or swiping left on the drawer.
 * - Displays every active/ready Safa module, active module sub-menus, and quick utilities.
 */
export function ModuleSideDrawer() {
  const open = useUiStore((s) => s.sideDrawerOpen);
  const openSideDrawer = useUiStore((s) => s.openSideDrawer);
  const closeSideDrawer = useUiStore((s) => s.closeSideDrawer);
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const openBrandKit = useUiStore((s) => s.openBrandKit);
  const authUser = useAuthStore((s) => s.user);
  const syncStatus = useSyncStore((s) => s.status);

  const location = useLocation();
  const navigate = useNavigate();
  const { allModules, checkUnlocked, checkEnabled } = useModules();

  const currentModule = getModuleByPathname(location.pathname);
  const drawerModules = allModules.filter(
    (m) => m.availability === 'ready' && (checkEnabled(m) || !checkUnlocked(m))
  );

  // Track left-swipe drag offset while drawer is open
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const drawerTouchRef = useRef<{ x: number; y: number } | null>(null);

  // Close drawer automatically whenever route changes
  useEffect(() => {
    closeSideDrawer();
  }, [location.pathname, location.search, closeSideDrawer]);

  // Global left-edge swipe-right gesture to open drawer
  useEffect(() => {
    let startX = 0;
    let startY = 0;
    let tracking = false;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const ui = useUiStore.getState();
      if (ui.sideDrawerOpen || ui.quickAddOpen || ui.moduleSwitcherOpen || ui.brandKitOpen) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        return;
      }
      const touch = e.touches[0];
      if (touch.clientX <= EDGE_SWIPE_ZONE_PX) {
        startX = touch.clientX;
        startY = touch.clientY;
        tracking = true;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!tracking || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      // Abort if user is clearly scrolling vertically
      if (Math.abs(dy) > 36 && Math.abs(dy) > Math.abs(dx)) {
        tracking = false;
        return;
      }
      if (dx >= OPEN_SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.3) {
        tracking = false;
        openSideDrawer();
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      const touch = e.changedTouches[0];
      if (!touch) return;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (dx >= OPEN_SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.3) {
        openSideDrawer();
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [openSideDrawer]);

  // Escape key & body scroll lock when drawer is open
  useEffect(() => {
    if (!open) {
      setDragOffsetX(0);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSideDrawer();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, closeSideDrawer]);

  if (!open) return null;

  const handleToggleTheme = async () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    await db.preferences.update('profile', { theme: next, updatedAt: Date.now() });
  };

  const handleNavigate = (route: string) => {
    closeSideDrawer();
    navigate(route);
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Tutup menu samping"
        onClick={closeSideDrawer}
        className="safa-backdrop-enter fixed inset-0 border-0 bg-black/45 p-0"
      />

      {/* Slide-over left panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu samping dan daftar modul Safa"
        onTouchStart={(e) => {
          if (e.touches.length !== 1) return;
          drawerTouchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchMove={(e) => {
          if (!drawerTouchRef.current || e.touches.length !== 1) return;
          const dx = e.touches[0].clientX - drawerTouchRef.current.x;
          const dy = e.touches[0].clientY - drawerTouchRef.current.y;
          if (dx < 0 && Math.abs(dx) > Math.abs(dy)) {
            setDragOffsetX(Math.max(-280, dx));
          }
        }}
        onTouchEnd={() => {
          if (dragOffsetX <= -CLOSE_SWIPE_THRESHOLD_PX) {
            closeSideDrawer();
          }
          setDragOffsetX(0);
          drawerTouchRef.current = null;
        }}
        style={dragOffsetX < 0 ? { transform: `translateX(${dragOffsetX}px)` } : undefined}
        className="safa-drawer-enter relative z-10 flex h-[100dvh] w-[min(86vw,312px)] flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-float)]"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <img
              src={assetUrl('icons/safa-icon.svg')}
              alt="Ikon Safa"
              width={36}
              height={36}
            />
            <div>
              <span className="font-display block text-[1.25rem] font-semibold leading-none tracking-[-0.02em]">
                Safa
              </span>
              <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                Ruang harian Muslimah
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={closeSideDrawer}
            aria-label="Tutup menu samping"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3.5">
          <button
            type="button"
            onClick={() => {
              closeSideDrawer();
              openQuickAdd(currentModule?.id === 'rencana' ? 'tugas' : 'transaksi', 'expense');
            }}
            className="mb-3.5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--r-btn)] border border-[var(--accent)] bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <Plus size={18} weight="bold" aria-hidden="true" />
            <span>Catat Cepat</span>
          </button>

          {/* Main App Links */}
          <nav aria-label="Menu utama Safa" className="mb-4 flex flex-col gap-1">
            <Link
              to="/"
              onClick={closeSideDrawer}
              className={[
                'flex min-h-[44px] items-center gap-3 rounded-[var(--r-input)] border px-3 py-2 text-sm font-semibold no-underline transition-colors',
                location.pathname === '/'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-transparent text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]'
              ].join(' ')}
            >
              <House size={19} weight={location.pathname === '/' ? 'duotone' : 'regular'} aria-hidden="true" />
              <span>Beranda</span>
            </Link>

            <Link
              to="/modul"
              onClick={closeSideDrawer}
              className={[
                'flex min-h-[44px] items-center gap-3 rounded-[var(--r-input)] border px-3 py-2 text-sm font-semibold no-underline transition-colors',
                location.pathname === '/modul'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-transparent text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]'
              ].join(' ')}
            >
              <SquaresFour
                size={19}
                weight={location.pathname === '/modul' ? 'duotone' : 'regular'}
                aria-hidden="true"
              />
              <span>Katalog Modul</span>
            </Link>

            <Link
              to="/ruang"
              onClick={closeSideDrawer}
              className={[
                'flex min-h-[44px] items-center gap-3 rounded-[var(--r-input)] border px-3 py-2 text-sm font-semibold no-underline transition-colors',
                location.pathname === '/ruang'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-transparent text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]'
              ].join(' ')}
            >
              <GearSix
                size={19}
                weight={location.pathname === '/ruang' ? 'duotone' : 'regular'}
                aria-hidden="true"
              />
              <span>Pengaturan &amp; Cloud</span>
            </Link>
          </nav>

          {/* All Modules List */}
          <div className="mb-1.5 flex items-center justify-between px-2">
            <span className="text-xs font-bold text-[var(--ink-muted)]">
              Modul Safa ({drawerModules.length})
            </span>
            <span className="text-[0.7rem] text-[var(--ink-muted)]">Geser kiri untuk tutup</span>
          </div>

          <nav aria-label="Daftar modul Safa di menu samping" className="flex flex-col gap-1.5">
            {drawerModules.map((mod) => {
              const isCurrent = currentModule?.id === mod.id;
              const unlocked = checkUnlocked(mod);
              const tone = MODULE_TONE_STYLES[mod.tileTone];

              return (
                <div key={mod.id}>
                  <button
                    type="button"
                    onClick={() => handleNavigate(mod.route)}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={[
                      'flex min-h-[48px] w-full items-center gap-3 rounded-[var(--r-btn)] border px-2.5 py-2 text-left transition-colors',
                      isCurrent
                        ? `border-[var(--accent)] bg-[var(--accent-soft)]/70 ${tone.barAccent}`
                        : 'border-transparent bg-transparent hover:bg-[var(--bg-canvas)]'
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]',
                        unlocked
                          ? tone.badge
                          : 'border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]'
                      ].join(' ')}
                    >
                      <ModuleIcon iconKey={mod.iconKey} size={19} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-primary)]">
                        <span className="truncate">{mod.name}</span>
                        {!unlocked && (
                          <LockSimple
                            size={13}
                            weight="bold"
                            className="shrink-0 text-[var(--warning)]"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <span className="block truncate text-[0.72rem] text-[var(--ink-muted)]">
                        {mod.tagline}
                      </span>
                    </span>
                  </button>

                  {/* Show sub-menus indented under active unlocked module */}
                  {isCurrent && unlocked && mod.subMenus.length > 0 && (
                    <div className="ml-6 mt-1 flex flex-col gap-0.5 border-l border-[var(--border-hairline)] pl-2.5">
                      {mod.subMenus.map((sub) => {
                        const subActive = isSubMenuActive(
                          sub.route,
                          location.pathname,
                          location.search
                        );
                        return (
                          <Link
                            key={sub.route}
                            to={sub.route}
                            onClick={closeSideDrawer}
                            aria-current={subActive ? 'page' : undefined}
                            className={[
                              'flex min-h-[40px] items-center gap-2 rounded-[var(--r-tag)] px-2.5 py-1.5 text-xs font-semibold no-underline transition-colors',
                              subActive
                                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
                            ].join(' ')}
                          >
                            <SubMenuIcon iconKey={sub.iconKey} size={16} active={subActive} />
                            <span className="truncate">{sub.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Footer Utilities */}
        <div className="border-t border-[var(--border-hairline)] px-3.5 py-3">
          <div className="grid grid-cols-2 gap-2">
            <Link
              to={authUser ? '/ruang' : '/masuk'}
              onClick={closeSideDrawer}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-2.5 text-xs font-semibold text-[var(--ink-primary)] no-underline hover:bg-[var(--bg-subtle)]"
            >
              {authUser ? (
                syncStatus === 'syncing' ? (
                  <ArrowsClockwise size={16} className="animate-spin text-[var(--accent)]" aria-hidden="true" />
                ) : syncStatus === 'offline' ? (
                  <CloudSlash size={16} className="text-[var(--warning)]" aria-hidden="true" />
                ) : (
                  <CloudCheck size={16} weight="duotone" className="text-[var(--sage)]" aria-hidden="true" />
                )
              ) : (
                <SignIn size={16} aria-hidden="true" />
              )}
              <span className="truncate">{authUser ? 'Cloud Aktif' : 'Masuk'}</span>
            </Link>

            <button
              type="button"
              onClick={() => void handleToggleTheme()}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-2.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
            >
              {theme === 'light' ? (
                <Moon size={16} aria-hidden="true" />
              ) : (
                <Sun size={16} aria-hidden="true" />
              )}
              <span className="truncate">{theme === 'light' ? 'Malam' : 'Terang'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              closeSideDrawer();
              openBrandKit();
            }}
            className="mt-2 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[var(--r-input)] border border-transparent bg-transparent px-2 text-xs font-semibold text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
          >
            <Palette size={15} aria-hidden="true" />
            <span>Kit Merek &amp; Panduan Safa</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
