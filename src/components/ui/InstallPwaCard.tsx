import { useState } from 'react';
import {
  ArrowsClockwise,
  CheckCircle,
  DeviceMobile,
  DownloadSimple,
  ShareNetwork,
  X
} from '@phosphor-icons/react';
import { PaperCard } from './Card';
import { Button } from './Button';
import { StatusTag } from './StatusTag';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { useUiStore } from '@/stores/useUiStore';
import { usePwaUpdateStore } from '@/stores/usePwaUpdateStore';
import { applyPwaUpdate, checkForPwaUpdate } from '@/services/pwaUpdateService';

interface InstallPwaCardProps {
  /** Compact dismissible banner for Beranda vs full permanent card for Pengaturan */
  compact?: boolean;
}

export function InstallPwaCard({ compact = false }: InstallPwaCardProps) {
  const {
    canPromptNative,
    isInstalled,
    isIosSafari,
    installing,
    dismissed,
    promptInstall,
    dismissBanner
  } = usePwaInstall();
  const pushToast = useUiStore((s) => s.pushToast);
  const needRefresh = usePwaUpdateStore((s) => s.needRefresh);
  const updating = usePwaUpdateStore((s) => s.updating);
  const checking = usePwaUpdateStore((s) => s.checking);
  const [showManualSteps, setShowManualSteps] = useState(false);

  const handleCheckUpdate = async () => {
    const res = await checkForPwaUpdate();
    if (!res.supported) {
      pushToast('Pembaruan otomatis aktif saat dibuka melalui HTTPS / aplikasi terpasang.');
      return;
    }
    if (res.updateAvailable) {
      pushToast('Pembaruan baru ditemukan! Ketuk Muat Ulang & Perbarui.', 'success');
    } else {
      pushToast('Safa sudah berada di versi terbaru.', 'success');
    }
  };

  // In compact Beranda mode, hide if already installed or dismissed
  if (compact && (isInstalled || dismissed)) {
    return null;
  }

  // In compact mode, show when native install prompt is available or on iOS Safari
  if (compact && !canPromptNative && !isIosSafari) {
    return null;
  }

  const handleInstall = async () => {
    if (canPromptNative) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        pushToast('Alhamdulillah, Safa berhasil dipasang ke layar utama.', 'success');
      }
      return;
    }
    setShowManualSteps((v) => !v);
  };

  if (compact) {
    return (
      <div
        role="region"
        aria-label="Pasang aplikasi Safa"
        className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-[var(--r-card)] border border-[var(--sage)]/35 bg-[var(--sage-soft)] px-4 py-3"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--bg-surface)] text-[var(--sage)]">
            <DeviceMobile size={22} weight="duotone" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="m-0 text-sm font-semibold text-[var(--ink-primary)]">
              Pasang Safa di Layar Utama
            </p>
            <p className="m-0 text-xs text-[var(--ink-muted)]">
              {isIosSafari && !canPromptNative
                ? 'Ketuk tombol Bagikan lalu pilih Tambah ke Layar Utama.'
                : 'Akses lebih cepat seperti aplikasi asli dan tetap lancar saat offline.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {canPromptNative && (
            <Button variant="primary" onClick={() => void handleInstall()} disabled={installing}>
              <DownloadSimple size={17} weight="bold" aria-hidden="true" />
              <span>{installing ? 'Memasang...' : 'Pasang'}</span>
            </Button>
          )}
          <button
            type="button"
            onClick={dismissBanner}
            aria-label="Tutup ajakan pasang aplikasi"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <PaperCard>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--sage-soft)] text-[var(--sage)]">
            <DeviceMobile size={22} weight="duotone" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display m-0 text-[1.08rem] font-semibold">
              Aplikasi Web (PWA)
            </h2>
            <span className="text-xs text-[var(--ink-muted)]">
              Pasang Safa ke layar utama ponsel atau komputer
            </span>
          </div>
        </div>
        <StatusTag tone={isInstalled ? 'safe' : 'soon'}>
          {isInstalled ? 'Sudah Terpasang' : 'Siap Dipasang'}
        </StatusTag>
      </div>

      {isInstalled ? (
        <div className="flex items-start gap-2.5 rounded-[var(--r-input)] border border-[var(--sage)]/30 bg-[var(--sage-soft)] p-3 text-sm text-[var(--ink-primary)]">
          <CheckCircle size={20} weight="duotone" className="mt-0.5 shrink-0 text-[var(--sage)]" aria-hidden="true" />
          <p className="m-0">
            Safa sedang berjalan dalam mode aplikasi terpasang (standalone) dan seluruh bacaan serta
            catatan tetap dapat diakses tanpa internet.
          </p>
        </div>
      ) : (
        <>
          <p className="mb-3 mt-0 text-sm text-[var(--ink-muted)]">
            Pasang Safa agar terbuka layar penuh tanpa bilah alamat peramban, lebih hemat kuota, dan
            tetap bisa mencatat ibadah serta keuangan saat offline.
          </p>

          <div className="flex flex-wrap gap-2">
            {canPromptNative ? (
              <Button variant="primary" onClick={() => void handleInstall()} disabled={installing}>
                <DownloadSimple size={18} weight="bold" aria-hidden="true" />
                <span>{installing ? 'Membuka pemasangan...' : 'Pasang Aplikasi Safa'}</span>
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => setShowManualSteps((v) => !v)}>
                <ShareNetwork size={18} aria-hidden="true" />
                <span>
                  {showManualSteps ? 'Sembunyikan Panduan' : 'Lihat Cara Pasang di Perangkat Ini'}
                </span>
              </Button>
            )}
          </div>

          {(showManualSteps || isIosSafari) && !canPromptNative && (
            <div className="mt-3 rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-xs leading-relaxed text-[var(--ink-primary)]">
              <p className="mb-1.5 mt-0 font-semibold">
                {isIosSafari
                  ? 'Panduan Pemasangan di iPhone / iPad (Safari):'
                  : 'Panduan Pemasangan Manual:'}
              </p>
              {isIosSafari ? (
                <ol className="m-0 space-y-1 pl-4">
                  <li>Ketuk tombol Bagikan (kotak dengan panah ke atas) di bagian bawah Safari.</li>
                  <li>Gulir ke bawah lalu pilih &quot;Tambah ke Layar Utama&quot; (Add to Home Screen).</li>
                  <li>Ketuk &quot;Tambah&quot; di pojok kanan atas. Ikon Safa akan muncul di layar utama.</li>
                </ol>
              ) : (
                <ol className="m-0 space-y-1 pl-4">
                  <li>Buka menu peramban (ikon titik tiga di pojok kanan atas Chrome/Edge).</li>
                  <li>Pilih &quot;Instal aplikasi&quot; atau &quot;Tambahkan ke layar utama&quot;.</li>
                  <li>Konfirmasi pemasangan, lalu buka Safa langsung dari ikon layar utama.</li>
                </ol>
              )}
            </div>
          )}
        </>
      )}

      {/* App Update Check & Refresh Action */}
      <div className="mt-3.5 border-t border-[var(--border-hairline)] pt-3">
        {needRefresh ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--r-input)] border border-[var(--sage)]/40 bg-[var(--sage-soft)] p-3">
            <div className="min-w-0 flex-1">
              <p className="m-0 text-xs font-semibold text-[var(--sage)]">
                Pembaruan versi terbaru siap dipasang
              </p>
              <p className="m-0 text-xs text-[var(--ink-muted)]">
                Muat ulang aplikasi untuk mengaktifkan pembaruan terbaru.
              </p>
            </div>
            <Button
              variant="primary"
              onClick={() => void applyPwaUpdate()}
              disabled={updating}
            >
              <ArrowsClockwise
                size={16}
                weight="bold"
                className={updating ? 'animate-spin' : ''}
                aria-hidden="true"
              />
              <span>{updating ? 'Memuat ulang...' : 'Muat Ulang & Perbarui'}</span>
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--ink-muted)]">
              Periksa apakah ada pembaruan fitur atau perbaikan baru
            </span>
            <Button
              variant="secondary"
              onClick={() => void handleCheckUpdate()}
              disabled={checking}
            >
              <ArrowsClockwise
                size={16}
                className={checking ? 'animate-spin' : ''}
                aria-hidden="true"
              />
              <span>{checking ? 'Memeriksa...' : 'Periksa Pembaruan'}</span>
            </Button>
          </div>
        )}
      </div>
    </PaperCard>
  );
}
