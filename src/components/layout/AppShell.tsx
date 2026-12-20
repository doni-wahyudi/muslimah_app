import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowsClockwise,
  CaretDown,
  CloudCheck,
  CloudSlash,
  List,
  Moon,
  Plus,
  Sun,
  UserCircle
} from '@phosphor-icons/react';
import { SideNav } from './SideNav';
import { BottomNav } from './BottomNav';
import { FloatingFocusBar } from './FloatingFocusBar';
import { QuickAddSheet } from './QuickAddSheet';
import { BrandKitModal } from './BrandKitModal';
import { ModuleSwitcherSheet } from './ModuleSwitcherSheet';
import { ModuleSideDrawer } from './ModuleSideDrawer';
import { ToastHost } from '@/components/ui/ToastHost';
import { useUiStore } from '@/stores/useUiStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSyncStore } from '@/stores/useSyncStore';
import { db } from '@/db/db';
import { getModuleByPathname } from '@/modules/registry';
import { MODULE_TONE_STYLES } from '@/modules/moduleTones';
import { ModuleIcon } from '@/modules/ModuleIcon';
import { assetUrl } from '@/utils/asset';

export function AppShell() {
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const openModuleSwitcher = useUiStore((s) => s.openModuleSwitcher);
  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const sideDrawerOpen = useUiStore((s) => s.sideDrawerOpen);
  const openSideDrawer = useUiStore((s) => s.openSideDrawer);
  const authUser = useAuthStore((s) => s.user);
  const syncStatus = useSyncStore((s) => s.status);

  const location = useLocation();
  const navigate = useNavigate();
  const currentModule = getModuleByPathname(location.pathname);

  const handleToggleTheme = async () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    await db.preferences.update('profile', { theme: next, updatedAt: Date.now() });
  };

  return (
    <div className="flex min-h-[100dvh]">
      <a href="#main-content" className="skip-link">
        Langsung ke konten utama
      </a>

      <SideNav />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact mobile header: Hamburger drawer button + brand/module switcher */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 sm:hidden">
          {currentModule ? (
            <div className="flex min-w-0 items-center gap-1.5">
              <button
                type="button"
                onClick={openSideDrawer}
                aria-label="Buka menu samping modul"
                aria-expanded={sideDrawerOpen}
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <List size={21} weight="bold" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                aria-label="Kembali ke Beranda Safa"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <ArrowLeft size={19} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={openModuleSwitcher}
                aria-label={`Modul aktif ${currentModule.name}. Ketuk untuk ganti modul`}
                className="inline-flex min-h-[44px] min-w-0 items-center gap-2 rounded-[var(--r-btn)] border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-left"
              >
                <span
                  className={[
                    'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px]',
                    MODULE_TONE_STYLES[currentModule.tileTone].badge
                  ].join(' ')}
                >
                  <ModuleIcon iconKey={currentModule.iconKey} size={16} />
                </span>
                <span className="font-display truncate text-base font-semibold">
                  {currentModule.shortLabel}
                </span>
                <CaretDown
                  size={14}
                  weight="bold"
                  className="shrink-0 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openSideDrawer}
                aria-label="Buka menu samping modul"
                aria-expanded={sideDrawerOpen}
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <List size={21} weight="bold" aria-hidden="true" />
              </button>
              <img
                src={assetUrl('icons/safa-icon.svg')}
                alt="Ikon Safa"
                width={34}
                height={34}
                fetchPriority="high"
              />
              <div>
                <span className="font-display block text-[1.25rem] font-semibold leading-none tracking-[-0.02em]">
                  Safa
                </span>
                <span className="mt-0.5 block text-[0.72rem] text-[var(--ink-muted)]">
                  Ruang harian Muslimah
                </span>
              </div>
            </div>
          )}

          <div className="flex shrink-0 items-center gap-1.5">
            {!currentModule && (
              <button
                type="button"
                onClick={() => navigate(authUser ? '/ruang' : '/masuk')}
                aria-label={authUser ? 'Lihat status sinkronisasi akun Safa' : 'Masuk atau daftar akun Safa'}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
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
                  <UserCircle size={19} aria-hidden="true" />
                )}
                <span>
                  {authUser
                    ? syncStatus === 'syncing'
                      ? 'Sinkron...'
                      : syncStatus === 'offline'
                        ? 'Offline'
                        : 'Cloud'
                    : 'Masuk'}
                </span>
              </button>
            )}
            {currentModule && (
              <button
                type="button"
                onClick={() =>
                  openQuickAdd(
                    currentModule.id === 'rencana' ? 'tugas' : 'transaksi',
                    'expense'
                  )
                }
                aria-label="Catat cepat transaksi atau rencana"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
              >
                <Plus size={19} weight="bold" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={
                theme === 'light' ? 'Aktifkan tema Malam Teduh' : 'Aktifkan tema Kertas Hangat'
              }
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
            >
              {theme === 'light' ? (
                <Moon size={19} aria-hidden="true" />
              ) : (
                <Sun size={19} aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="app-main-pad mx-auto w-full max-w-[960px] flex-1"
        >
          <Outlet />
        </main>
      </div>

      <FloatingFocusBar />
      <BottomNav />
      <ModuleSideDrawer />
      <QuickAddSheet />
      <BrandKitModal />
      <ModuleSwitcherSheet />
      <ToastHost />
    </div>
  );
}
