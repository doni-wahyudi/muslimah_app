import { assetUrl } from '@/utils/asset';

interface SplashScreenProps {
  message?: string;
}

/**
 * Branded PWA loading / splash screen matching the pre-hydration HTML boot shell
 * for zero flash when launching Safa as an installed standalone app.
 */
export function SplashScreen({ message = 'Menyiapkan ruang harian Muslimah...' }: SplashScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[100dvh] flex-col items-center justify-center bg-[var(--bg-canvas)] px-6 py-8 text-center text-[var(--ink-primary)]"
    >
      <div className="relative flex flex-col items-center">
        <div className="mb-3.5 inline-flex h-[84px] w-[84px] items-center justify-center rounded-[24px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
          <img
            src={assetUrl('icons/safa-icon.svg')}
            alt="Ikon Safa"
            width={56}
            height={56}
            fetchPriority="high"
          />
        </div>
        <h1 className="font-display m-0 text-[1.9rem] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Safa
        </h1>
        <p className="mb-5 mt-1 text-sm text-[var(--ink-muted)]">{message}</p>

        <div
          aria-hidden="true"
          className="h-1 w-[156px] overflow-hidden rounded-full bg-[var(--border-hairline)]"
        >
          <div className="safa-splash-bar h-full w-[45%] rounded-full bg-[var(--sage)]" />
        </div>
      </div>
    </div>
  );
}
