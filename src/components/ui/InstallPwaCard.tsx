import { useState } from 'react';
import {
  ArrowsClockwise,
  CheckCircle,
  DeviceMobile,
  DownloadSimple,
  ShareNetwork,
  WarningCircle,
  X
} from '@phosphor-icons/react';
import { PaperCard } from './Card';
import { Button } from './Button';
import { StatusTag } from './StatusTag';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { useUiStore } from '@/stores/useUiStore';
import { usePwaUpdateStore } from '@/stores/usePwaUpdateStore';
import {
  applyPwaUpdate,
  checkForPwaUpdate,
  repairPwaServiceWorker
} from '@/services/pwaUpdateService';

interface InstallPwaCardProps {
  /** Compact dismissible banner for Beranda vs full permanent card for Pengaturan */
  compact?: boolean;
}

export function InstallPwaCard({ compact = false }: InstallPwaCardProps) {
  const {
    canPromptNative,
    isInstalled,
    isIos,
    isIosSafari,
    isInAppBrowser,
    installing,
    dismissed,
    promptInstall,
    dismissBanner
  } = usePwaInstall();
  const pushToast = useUiStore((s) => s.pushToast);
  const needRefresh = usePwaUpdateStore((s) => s.needRefresh);
  const updating = usePwaUpdateStore((s) => s.updating);
  const checking = usePwaUpdateStore((s) => s.checking);
  const swStatus = usePwaUpdateStore((s) => s.swStatus);
  const swError = usePwaUpdateStore((s) => s.swError);
  const [showManualSteps, setShowManualSteps] = useState(false);
  const [repairing, setRepairing] = useState(false);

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

  const handleRepairSw = async () => {
    setRepairing(true);
    pushToast('Menyegarkan cache aplikasi tanpa menghapus data pribadi...');
    await repairPwaServiceWorker();
  };

  // In compact Beranda mode, hide if already installed or dismissed
  if (compact && (isInstalled || dismissed)) {
    return null;
  }

  // In compact mode, show for native prompt, iOS browsers, or in-app browsers
  if (compact && !canPromptNative && !isIos && !isInAppBrowser) {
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
              {isInAppBrowser ? 'Buka di Chrome / Safari untuk Memasang' : 'Pasang Safa di Layar Utama'}
            </p>
            <p className="m-0 text-xs text-[var(--ink-muted)]">
              {isInAppBrowser
                ? 'Peramban di dalam aplikasi (WhatsApp/Instagram) belum mendukung instalasi PWA. Ketuk menu lalu pilih Buka di Browser.'
                : isIos && !canPromptNative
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
        <StatusTag tone={isInstalled ? 'safe' : swStatus === 'error' ? 'warn' : 'soon'}>
          {isInstalled
            ? 'Sudah Terpasang'
            : swStatus === 'error'
              ? 'Perlu Segarkan'
              : 'Siap Dipasang'}
        </StatusTag>
      </div>

      {isInAppBrowser && !isInstalled && (
        <div
          role="status"
          className="mb-3 flex items-start gap-2 rounded-[var(--r-input)] border border-[var(--warning)] bg-[var(--warning-soft)] p-3 text-xs leading-relaxed text-[var(--ink-primary)]"
        >
          <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-[var(--warning)]" aria-hidden="true" />
          <p className="m-0">
            Anda sedang membuka Safa lewat peramban dalam aplikasi (seperti WhatsApp, Instagram,
            atau Telegram). Ketuk ikon titik tiga di pojok kanan atas lalu pilih{' '}
            <strong>Buka di Chrome</strong> atau <strong>Buka di Safari</strong> agar tombol instal
            aplikasi muncul.
          </p>
        </div>
      )}

      {swStatus === 'error' && swError && (
        <div
          role="alert"
          className="mb-3 rounded-[var(--r-input)] border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs text-[var(--danger)]"
        >
          Status offline/PWA belum aktif: {swError}
        </div>
      )}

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

          {(showManualSteps || isIos) && !canPromptNative && (
            <div className="mt-3 rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-xs leading-relaxed text-[var(--ink-primary)]">
              <p className="mb-1.5 mt-0 font-semibold">
                {isIos
                  ? isIosSafari
                    ? 'Panduan Pemasangan di iPhone / iPad (Safari):'
                    : 'Panduan Pemasangan di iPhone / iPad:'
                  : 'Panduan Pemasangan Manual (Android / Desktop):'}
              </p>
              {isIos ? (
                <ol className="m-0 space-y-1 pl-4">
                  <li>Pastikan halaman terbuka di Safari atau Chrome iOS (bukan tautan di dalam aplikasi).</li>
                  <li>Ketuk tombol Bagikan (ikon kotak dengan panah ke atas).</li>
                  <li>Pilih &quot;Tambah ke Layar Utama&quot; (Add to Home Screen).</li>
                  <li>Ketuk &quot;Tambah&quot; di pojok kanan atas. Ikon Safa akan muncul di layar utama.</li>
                </ol>
              ) : (
                <ol className="m-0 space-y-1 pl-4">
                  <li>Pastikan Safa dibuka langsung di Chrome, Edge, atau Samsung Internet.</li>
                  <li>Ketuk menu peramban (ikon titik tiga di pojok kanan atas).</li>
                  <li>Pilih &quot;Instal aplikasi&quot; atau &quot;Tambahkan ke layar utama&quot;.</li>
                  <li>Konfirmasi pemasangan. Jika menu belum muncul, coba tekan &quot;Segarkan Cache PWA&quot; di bawah lalu buka kembali.</li>
                </ol>
              )}
            </div>
          )}
        </>
      )}

      {/* App Update Check, Status & Safe Cache Repair */}
      <div className="mt-3.5 space-y-2.5 border-t border-[var(--border-hairline)] pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
          <span>
            Status offline:{' '}
            <strong className="text-[var(--ink-primary)]">
              {swStatus === 'active'
                ? 'Aktif & Siap Offline'
                : swStatus === 'registering'
                  ? 'Menyiapkan...'
                  : swStatus === 'error'
                    ? 'Perlu Disegarkan'
                    : swStatus === 'unsupported'
                      ? 'Tidak didukung peramban ini'
                      : 'Menunggu'}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => void handleRepairSw()}
            disabled={repairing}
            className="min-h-[44px] rounded-[var(--r-tag)] border-0 bg-transparent px-2 text-xs font-semibold text-[var(--accent)] underline underline-offset-2 hover:bg-[var(--accent-soft)] disabled:opacity-60"
          >
            {repairing ? 'Menyegarkan...' : 'Segarkan Cache PWA'}
          </button>
        </div>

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
