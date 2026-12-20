import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateViews';
import { ensureInitialData } from '@/db/seed';
import { processDueRecurringRules } from '@/features/keuangan/recurringService';
import { ModuleGate } from '@/modules/ModuleGate';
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
    ensureInitialData()
      .then(async (prefs) => {
        if (!active) return;
        setTheme(prefs.theme);
        setHideBalances(prefs.hideBalances ?? false);
        setArabicFontScale(prefs.arabicFontScale ?? 'md');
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
    return () => {
      active = false;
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
    return (
      <div className="mx-auto max-w-[600px] p-6">
        <LoadingSkeleton label="Menyiapkan Ruang Harian Safa..." />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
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
    </ErrorBoundary>
  );
}

export default App;
