import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Moon, Sun } from '@phosphor-icons/react';
import { MihrabCard } from '@/components/ui/Card';
import { EditorialIllustration } from '@/components/ui/EditorialIllustration';
import { useUiStore } from '@/stores/useUiStore';
import { db } from '@/db/db';
import { assetUrl } from '@/utils/asset';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);

  const handleToggleTheme = async () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    await db.preferences.update('profile', { theme: next, updatedAt: Date.now() });
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Compact top navigation bar */}
      <header className="mx-auto flex w-full max-w-[560px] items-center justify-between px-4 pb-2 pt-4">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--r-btn)] border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] no-underline hover:bg-[var(--bg-subtle)]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Kembali ke Beranda</span>
        </Link>

        <button
          type="button"
          onClick={() => void handleToggleTheme()}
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
      </header>

      <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center px-4 pb-10 pt-2">
        <div className="safa-page-enter">
          <div className="mb-4 flex items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2.5">
              <img
                src={assetUrl('icons/safa-icon.svg')}
                alt="Ikon Safa"
                width={42}
                height={42}
                fetchPriority="high"
              />
              <div>
                <span className="font-display block text-[1.4rem] font-semibold leading-none tracking-[-0.02em]">
                  Safa
                </span>
                <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                  Ruang harian Muslimah
                </span>
              </div>
            </div>

            <EditorialIllustration
              src={assetUrl('illustrations/beranda-morning.webp')}
              alt="Ilustrasi Muslimah Safa menulis di buku harian"
              width={599}
              height={799}
              className="w-[68px]"
            />
          </div>

          <MihrabCard className="p-5 sm:p-6">
            <h1 className="safa-h1 mb-1">{title}</h1>
            <p className="mb-5 mt-0 text-sm text-[var(--ink-muted)]">{subtitle}</p>
            {children}
          </MihrabCard>
        </div>
      </main>
    </div>
  );
}
