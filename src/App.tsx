import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { SplashScreen } from '@/components/ui/SplashScreen';
import { PwaUpdateBanner } from '@/components/ui/PwaUpdateBanner';
import { PinLockOverlay } from '@/components/ui/PinLockOverlay';
import { ensureInitialData } from '@/db/seed';
import { processDueRecurringRules } from '@/features/keuangan/recurringService';
import { ModuleGate } from '@/modules/ModuleGate';
import { initAuthSession } from '@/services/authService';
import { startAutoSyncController } from '@/services/cloudSyncService';
import { initPwaUpdateListener } from '@/services/pwaUpdateService';
import { usePinStore } from '@/stores/usePinStore';
import { useUiStore } from '@/stores/useUiStore';

const BerandaPage = lazy(() =>
  import('@/features/beranda/BerandaPage').then((m) => ({ default: m.BerandaPage }))
);
const RencanaPage = lazy(() =>
  import('@/features/rencana/RencanaPage').then((m) => ({ default: m.RencanaPage }))
);
const IbadahPage = lazy(() =>
  import('@/features/ibadah/IbadahPage').then((m) => ({ default: m.IbadahPage }))
);
const KeuanganPage = lazy(() =>
  import('@/features/keuangan/KeuanganPage').then((m) => ({ default: m.KeuanganPage }))
);
const UsahaPage = lazy(() =>
  import('@/features/usaha/UsahaPage').then((m) => ({ default: m.UsahaPage }))
);
const RuangPage = lazy(() =>
  import('@/features/ruang/RuangPage').then((m) => ({ default: m.RuangPage }))
);
const PantryPage = lazy(() =>
  import('@/features/dapur/PantryPage').then((m) => ({ default: m.PantryPage }))
);
const TantanganQadhaPage = lazy(() =>
  import('@/features/dapur/TantanganQadhaPage').then((m) => ({
    default: m.TantanganQadhaPage
  }))
);
const KesejahteraanBacaanPage = lazy(() =>
  import('@/features/dapur/KesejahteraanBacaanPage').then((m) => ({
    default: m.KesejahteraanBacaanPage
  }))
);
const ModulCatalogPage = lazy(() =>
  import('@/features/modul/ModulCatalogPage').then((m) => ({
    default: m.ModulCatalogPage
  }))
);
const LoginPage = lazy(() =>
  import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const SignupPage = lazy(() =>
  import('@/features/auth/SignupPage').then((m) => ({ default: m.SignupPage }))
);

export function App() {
  const setTheme = useUiStore((s) => s.setTheme);
  const setHideBalances = useUiStore((s) => s.setHideBalances);
  const setArabicFontScale = useUiStore((s) => s.setArabicFontScale);
  const pushToast = useUiStore((s) => s.pushToast);
  const [initError, setInitError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const recurringChecked = useRef(false);

  useEffect(() => {
    let active = true;
    let unsubscribeAuth: (() => void) | null = null;
    const stopAutoSync = startAutoSyncController();
    const stopPwaListener = initPwaUpdateListener();

    Promise.all([ensureInitialData(), initAuthSession()])
      .then(async ([prefs, unsub]) => {
        if (!active) {
          unsub();
          return;
        }
        unsubscribeAuth = unsub;
        setTheme(prefs.theme);
        setHideBalances(prefs.hideBalances ?? false);
        setArabicFontScale(prefs.arabicFontScale ?? 'md');
        const hasPin = Boolean(prefs.pinEnabled && prefs.pinHash);
        usePinStore.getState().setPinEnabled(hasPin);
        if (hasPin) {
          usePinStore.getState().setLocked(true);
        }
        if (!recurringChecked.current) {
          recurringChecked.current = true;
          const generated = await processDueRecurringRules();
          if (generated > 0 && active) {
            pushToast(`${generated} transaksi rutin jatuh tempo otomatis dicatat.`, 'success');
          }
        }
        setReady(true);
      })
      .catch(() => {
        if (!active) return;
        setInitError('Penyimpanan lokal peramban tidak dapat diakses saat ini.');
      });
    let hiddenSince: number | null = null;
    const onVisibilityLock = () => {
      const pinState = usePinStore.getState();
      if (!pinState.pinEnabled) return;
      if (document.visibilityState === 'hidden') {
        hiddenSince = Date.now();
      } else if (document.visibilityState === 'visible' && hiddenSince !== null) {
        if (Date.now() - hiddenSince >= 120_000) {
          pinState.setLocked(true);
        }
        hiddenSince = null;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityLock);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibilityLock);
      stopAutoSync();
      stopPwaListener();
      if (unsubscribeAuth) unsubscribeAuth();
    };
  }, [setTheme, setHideBalances, setArabicFontScale, pushToast]);

  if (initError) {
    return (
      <div className="p-6">
        <ErrorState
          title="Gagal membuka penyimpanan perangkat"
          description={initError}
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  if (!ready) {
    return <SplashScreen message="Menyiapkan ruang harian Muslimah..." />;
  }

  return (
    <ErrorBoundary>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route
            path="/masuk"
            element={
              <Suspense fallback={<SplashScreen message="Membuka halaman masuk..." />}>
                <LoginPage />
              </Suspense>
            }
          />
          <Route
            path="/daftar"
            element={
              <Suspense fallback={<SplashScreen message="Membuka halaman pendaftaran..." />}>
                <SignupPage />
              </Suspense>
            }
          />
          <Route path="/login" element={<Navigate to="/masuk" replace />} />
          <Route path="/signup" element={<Navigate to="/daftar" replace />} />
          <Route path="/" element={<AppShell />}>
            <Route
              index
              element={
                <Suspense fallback={<LoadingSkeleton label="Memuat Beranda..." />}>
                  <BerandaPage />
                </Suspense>
              }
            />
            <Route
              path="rencana"
              element={
                <ModuleGate moduleId="rencana">
                  <Suspense fallback={<LoadingSkeleton label="Memuat Rencana & Ibadah..." />}>
                    <RencanaPage />
                  </Suspense>
                </ModuleGate>
              }
            />
            <Route
              path="ibadah"
              element={
                <ModuleGate moduleId="ibadah">
                  <Suspense fallback={<LoadingSkeleton label="Memuat Dzikir & Al-Qur'an..." />}>
                    <IbadahPage />
                  </Suspense>
                </ModuleGate>
              }
            />
            <Route
              path="keuangan"
              element={
                <ModuleGate moduleId="keuangan">
                  <Suspense fallback={<LoadingSkeleton label="Memuat Keuangan..." />}>
                    <KeuanganPage />
                  </Suspense>
                </ModuleGate>
              }
            />
            <Route
              path="usaha"
              element={
                <ModuleGate moduleId="usaha">
                  <Suspense fallback={<LoadingSkeleton label="Memuat Usaha & Arisan..." />}>
                    <UsahaPage />
                  </Suspense>
                </ModuleGate>
              }
            />
            <Route
              path="dapur"
              element={
                <ModuleGate moduleId="dapur">
                  <Suspense fallback={<LoadingSkeleton label="Memuat Stok Dapur..." />}>
                    <PantryPage />
                  </Suspense>
                </ModuleGate>
              }
            />
            <Route
              path="tantangan"
              element={
                <ModuleGate moduleId="tantangan">
                  <Suspense fallback={<LoadingSkeleton label="Memuat Tantangan & Qadha..." />}>
                    <TantanganQadhaPage />
                  </Suspense>
                </ModuleGate>
              }
            />
            <Route
              path="jurnal"
              element={
                <ModuleGate moduleId="jurnal">
                  <Suspense fallback={<LoadingSkeleton label="Memuat Jurnal & Bacaan..." />}>
                    <KesejahteraanBacaanPage />
                  </Suspense>
                </ModuleGate>
              }
            />
            <Route
              path="modul"
              element={
                <Suspense fallback={<LoadingSkeleton label="Memuat Katalog Modul..." />}>
                  <ModulCatalogPage />
                </Suspense>
              }
            />
            <Route
              path="ruang"
              element={
                <Suspense fallback={<LoadingSkeleton label="Memuat Pengaturan..." />}>
                  <RuangPage />
                </Suspense>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <PinLockOverlay />
      <PwaUpdateBanner />
    </ErrorBoundary>
  );
}

export default App;
