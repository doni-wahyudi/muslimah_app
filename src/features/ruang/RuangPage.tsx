import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowsClockwise,
  CloudArrowUp,
  CloudCheck,
  CloudSlash,
  Crosshair,
  Moon,
  Sun,
  Palette,
  SignIn,
  SignOut,
  UserCircle
} from '@phosphor-icons/react';
import {
  HaidCrescentLeafIcon,
  JournalQuillIcon,
  MizanScaleIcon,
  PantryJarIcon,
  QadhaMoonIcon
} from '@/components/icons/SafaIcons';
import { db } from '@/db/db';
import { DEFAULT_PREFERENCES } from '@/db/seed';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { LoadingSkeleton } from '@/components/ui/StateViews';
import { InstallPwaCard } from '@/components/ui/InstallPwaCard';
import { PinSecurityCard } from './PinSecurityCard';
import { useUiStore } from '@/stores/useUiStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSyncStore } from '@/stores/useSyncStore';
import { signOutUser } from '@/services/authService';
import { countPendingLocalChanges, syncNow } from '@/services/cloudSyncService';
import { INDONESIA_CITIES } from '@/utils/prayer';
import { formatDateShortIndo, inclusiveDaysBetween } from '@/utils/date';
import { getActiveHaidCycle, toggleHaidMode } from '@/features/rencana/haidService';

export function RuangPage() {
  const navigate = useNavigate();
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const openBrandKit = useUiStore((s) => s.openBrandKit);
  const pushToast = useUiStore((s) => s.pushToast);
  const authUser = useAuthStore((s) => s.user);
  const isSupabaseConfigured = useAuthStore((s) => s.isConfigured);
  const syncStatus = useSyncStore((s) => s.status);
  const lastSyncedAt = useSyncStore((s) => s.lastSyncedAt);
  const pendingCount = useSyncStore((s) => s.pendingCount);
  const lastSummary = useSyncStore((s) => s.lastSummary);
  const lastSyncError = useSyncStore((s) => s.lastError);
  const autoSyncEnabled = useSyncStore((s) => s.autoSyncEnabled);
  const setAutoSyncEnabled = useSyncStore((s) => s.setAutoSyncEnabled);
  const setPendingCount = useSyncStore((s) => s.setPendingCount);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    void countPendingLocalChanges().then(setPendingCount);
  }, [setPendingCount]);

  const prefs = useLiveQuery(() => db.preferences.get('profile'));
  const haidCycles = useLiveQuery(() =>
    db.haidCycles.filter((c) => c.deletedAt === null).reverse().sortBy('startDate')
  );

  const activePrefs = prefs ?? DEFAULT_PREFERENCES;

  const [displayName, setDisplayName] = useState(activePrefs.displayName);
  const [cityId, setCityId] = useState(activePrefs.cityId);
  const [salaryDay, setSalaryDay] = useState(String(activePrefs.salaryDay));
  const [isRamadanToggle, setIsRamadanToggle] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (!prefs) return;
    setDisplayName(prefs.displayName);
    setCityId(prefs.cityId);
    setSalaryDay(String(prefs.salaryDay));
  }, [prefs]);

  if (prefs === undefined || haidCycles === undefined) {
    return <LoadingSkeleton label="Memuat pengaturan Ruang Safa..." />;
  }

  const activeHaid = getActiveHaidCycle(haidCycles);
  const haidActive = Boolean(activeHaid);
  const recentCycles = [...haidCycles].sort((a, b) => b.startDate.localeCompare(a.startDate)).slice(0, 5);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedName = displayName.trim() || 'Sahabat';
    const dayNum = Math.min(28, Math.max(1, Number.parseInt(salaryDay, 10) || 25));
    const chosenCity = INDONESIA_CITIES.find((c) => c.id === cityId);

    await db.preferences.put({
      ...activePrefs,
      displayName: cleanedName,
      cityId: chosenCity ? chosenCity.id : activePrefs.cityId,
      cityName: chosenCity ? chosenCity.name : activePrefs.cityName,
      lat: chosenCity ? chosenCity.lat : activePrefs.lat,
      lng: chosenCity ? chosenCity.lng : activePrefs.lng,
      salaryDay: dayNum,
      updatedAt: Date.now()
    });
    pushToast('Pengaturan pribadi berhasil disimpan di perangkat.', 'success');
  };

  const handleUseDeviceLocation = () => {
    if (!('geolocation' in navigator)) {
      pushToast('Perangkat ini tidak mendukung deteksi lokasi otomatis.', 'danger');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await db.preferences.put({
          ...activePrefs,
          cityId: 'custom-gps',
          cityName: 'Lokasi Perangkat',
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
          updatedAt: Date.now()
        });
        setCityId('custom-gps');
        setLocating(false);
        pushToast('Koordinat waktu sholat diperbarui dari lokasi perangkat.', 'success');
      },
      () => {
        setLocating(false);
        pushToast('Izin lokasi ditolak. Silakan pilih kota dari daftar.', 'danger');
      },
      { timeout: 8000 }
    );
  };

  const handleToggleTheme = async () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    await db.preferences.update('profile', { theme: next, updatedAt: Date.now() });
  };

  const handleToggleHaid = async () => {
    const res = await toggleHaidMode({ isRamadan: isRamadanToggle });
    if (res.active) {
      pushToast('Mode Haid aktif.', 'success');
    } else {
      pushToast(`Mode Haid selesai (${res.durationDays ?? 1} hari tercatat).`, 'success');
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const res = await signOutUser();
      if (res.ok) {
        pushToast('Anda telah keluar dari akun cloud. Data lokal tetap aman di perangkat.');
      } else if (res.error) {
        pushToast(res.error, 'danger');
      }
    } finally {
      setSigningOut(false);
    }
  };

  const formatLastSync = (ts: number | null): string => {
    if (!ts) return 'Belum pernah disinkronkan';
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      }).format(new Date(ts));
    } catch {
      return new Date(ts).toLocaleString('id-ID');
    }
  };

  const syncTagTone: 'safe' | 'warn' | 'over' | 'soon' = !authUser
    ? 'soon'
    : syncStatus === 'error'
      ? 'over'
      : syncStatus === 'offline'
        ? 'warn'
        : syncStatus === 'syncing'
          ? 'soon'
          : 'safe';

  const syncTagLabel = !authUser
    ? 'Lokal'
    : syncStatus === 'syncing'
      ? 'Menyinkronkan...'
      : syncStatus === 'offline'
        ? 'Offline'
        : syncStatus === 'error'
          ? 'Gagal Sinkron'
          : 'Tersinkron';

  const handleManualSync = async (forceFullPush = false) => {
    await syncNow({ forceFullPush, silent: false });
  };

  return (
    <div className="safa-page-enter space-y-6">
      <div>
        <h1 className="safa-h1">Ruang Safa</h1>
        <p className="mb-0 mt-1 text-[0.84rem] text-[var(--ink-muted)]">
          Akun cloud, sinkronisasi lintas perangkat, pemasangan PWA, dan pengaturan pribadi
        </p>
      </div>

      {/* Account Cloud + Installable PWA Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <PaperCard>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--accent-soft)] text-[var(--accent)]">
                {authUser ? (
                  syncStatus === 'offline' ? (
                    <CloudSlash size={22} weight="duotone" aria-hidden="true" />
                  ) : (
                    <CloudCheck size={22} weight="duotone" aria-hidden="true" />
                  )
                ) : (
                  <UserCircle size={24} weight="duotone" aria-hidden="true" />
                )}
              </span>
              <div>
                <h2 className="font-display m-0 text-[1.08rem] font-semibold">
                  Akun &amp; Sinkronisasi Cloud
                </h2>
                <span className="text-xs text-[var(--ink-muted)]">
                  {authUser ? authUser.email : 'Mode Perangkat Lokal (Offline-First)'}
                </span>
              </div>
            </div>
            <StatusTag tone={syncTagTone}>{syncTagLabel}</StatusTag>
          </div>

          {authUser ? (
            <div className="space-y-3">
              <div className="rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-xs leading-relaxed">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[var(--ink-muted)]">Terakhir sinkron</span>
                  <strong className="tabular text-[var(--ink-primary)]">
                    {formatLastSync(lastSyncedAt)}
                  </strong>
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[var(--ink-muted)]">Menunggu diunggah</span>
                  <strong className="tabular text-[var(--ink-primary)]">
                    {pendingCount} catatan lokal
                  </strong>
                </div>
                {lastSummary && (
                  <p className="mb-0 mt-1.5 border-t border-[var(--border-hairline)] pt-1.5 text-[var(--ink-muted)]">
                    Ringkasan terakhir: {lastSummary.pushed} catatan diunggah, {lastSummary.pulled}{' '}
                    diperbarui dari cloud.
                  </p>
                )}
              </div>

              {lastSyncError && (
                <div
                  role="alert"
                  className="rounded-[var(--r-input)] border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]"
                >
                  {lastSyncError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2">
                <div>
                  <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                    Sinkronisasi Otomatis
                  </span>
                  <span className="block text-[0.72rem] text-[var(--ink-muted)]">
                    Sinkron otomatis saat kembali online atau membuka aplikasi
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoSyncEnabled}
                  aria-label="Aktifkan atau matikan sinkronisasi otomatis"
                  onClick={() => setAutoSyncEnabled(!autoSyncEnabled)}
                  className={[
                    'min-h-[38px] rounded-[var(--r-tag)] border px-3 text-xs font-semibold transition-colors',
                    autoSyncEnabled
                      ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage)]'
                      : 'border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--ink-muted)]'
                  ].join(' ')}
                >
                  {autoSyncEnabled ? 'Aktif' : 'Nonaktif'}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  onClick={() => void handleManualSync(false)}
                  disabled={syncStatus === 'syncing'}
                >
                  <ArrowsClockwise
                    size={17}
                    weight="bold"
                    className={syncStatus === 'syncing' ? 'animate-spin' : ''}
                    aria-hidden="true"
                  />
                  <span>
                    {syncStatus === 'syncing' ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}
                  </span>
                </Button>

                <Button
                  variant="secondary"
                  onClick={() => void handleManualSync(true)}
                  disabled={syncStatus === 'syncing'}
                >
                  <CloudArrowUp size={17} aria-hidden="true" />
                  <span>Cadangkan Penuh</span>
                </Button>

                <Button
                  variant="ghost"
                  onClick={() => void handleSignOut()}
                  disabled={signingOut}
                >
                  <SignOut size={17} aria-hidden="true" />
                  <span>{signingOut ? 'Keluar...' : 'Keluar'}</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="m-0 text-sm text-[var(--ink-muted)]">
                Masuk atau buat akun Safa untuk menyinkronkan catatan ibadah, keuangan, dapur, usaha,
                dan modul Anda secara otomatis lintas perangkat.
              </p>
              {pendingCount > 0 && (
                <p className="tabular m-0 rounded-[var(--r-input)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-muted)]">
                  Tersimpan lokal di perangkat: <strong className="text-[var(--ink-primary)]">{pendingCount} catatan</strong>{' '}
                  siap dicadangkan otomatis begitu Anda masuk.
                </p>
              )}
              {!isSupabaseConfigured && (
                <p className="m-0 rounded-[var(--r-input)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-muted)]">
                  Catatan pengembang: Tambahkan secret{' '}
                  <code className="font-mono">VITE_SUPABASE_URL</code> dan{' '}
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> di GitHub agar
                  sinkronisasi cloud aktif.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" onClick={() => navigate('/masuk')}>
                  <SignIn size={17} weight="bold" aria-hidden="true" />
                  <span>Masuk</span>
                </Button>
                <Button variant="secondary" onClick={() => navigate('/daftar')}>
                  <span>Daftar Akun Baru</span>
                </Button>
              </div>
            </div>
          )}
        </PaperCard>

        <InstallPwaCard />
      </div>

      {/* Personal Settings + Mode Haid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <PaperCard>
          <h2 className="font-display mb-3 mt-0 text-[1.08rem] font-semibold">
            Profil &amp; Lokasi Waktu Sholat
          </h2>
          <form onSubmit={handleSaveProfile}>
            <FormField id="pref-name" label="Nama panggilan untuk sapaan harian">
              <input
                id="pref-name"
                type="text"
                className={INPUT_CLASS}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Nama panggilan Anda"
              />
            </FormField>

            <FormField
              id="pref-city"
              label="Kota jadwal sholat (Metode Kemenag RI, offline)"
            >
              <select
                id="pref-city"
                className={INPUT_CLASS}
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
              >
                {cityId === 'custom-gps' && (
                  <option value="custom-gps">Lokasi Perangkat (Koordinat GPS)</option>
                )}
                {INDONESIA_CITIES.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}, {city.province}
                  </option>
                ))}
              </select>
            </FormField>

            <div className="mb-3.5">
              <Button variant="secondary" onClick={handleUseDeviceLocation} disabled={locating}>
                <Crosshair size={18} aria-hidden="true" />
                <span>{locating ? 'Mencari koordinat...' : 'Gunakan Lokasi Perangkat'}</span>
              </Button>
            </div>

            <FormField
              id="pref-salary-day"
              label="Tanggal mulai siklus anggaran bulanan (1 s.d. 28)"
              hint="Dipakai langsung oleh modul Keuangan untuk menghitung siklus anggaran Anda."
            >
              <input
                id="pref-salary-day"
                type="number"
                min="1"
                max="28"
                className={INPUT_CLASS}
                value={salaryDay}
                onChange={(e) => setSalaryDay(e.target.value)}
              />
            </FormField>

            <Button type="submit" fullWidth>
              Simpan Pengaturan
            </Button>
          </form>
        </PaperCard>

        <div className="space-y-4">
          <PaperCard>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display m-0 text-[1.08rem] font-semibold">
                Mode Haid &amp; Udzur Syar&apos;i
              </h2>
              <StatusTag tone={haidActive ? 'safe' : 'soon'}>
                {haidActive ? 'Aktif' : 'Nonaktif'}
              </StatusTag>
            </div>
            <p className="mb-3 mt-0 text-sm text-[var(--ink-muted)]">
              Mengaktifkan Mode Haid menjeda rutinitas sholat dan puasa tanpa memutus capaian
              harian, serta mencatat durasi siklus secara pribadi di perangkat Anda.
            </p>

            {!haidActive && (
              <label
                htmlFor="haid-ramadan-check"
                className="mb-3 flex min-h-[44px] items-center gap-3 rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
              >
                <input
                  id="haid-ramadan-check"
                  type="checkbox"
                  checked={isRamadanToggle}
                  onChange={(e) => setIsRamadanToggle(e.target.checked)}
                  className="h-5 w-5 accent-[var(--sage)]"
                />
                <span>Tandai sebagai masa Ramadan (hitung hari Qadha puasa)</span>
              </label>
            )}

            <Button variant={haidActive ? 'secondary' : 'primary'} onClick={handleToggleHaid}>
              <HaidCrescentLeafIcon size={18} />
              <span>{haidActive ? 'Akhiri Mode Haid' : 'Aktifkan Mode Haid'}</span>
            </Button>

            {recentCycles.length > 0 && (
              <div className="mt-4 border-t border-[var(--border-hairline)] pt-3">
                <h3 className="mb-1.5 mt-0 text-xs font-bold text-[var(--ink-muted)]">
                  Riwayat Siklus Terakhir (Lokal)
                </h3>
                <ul className="ruled-list">
                  {recentCycles.map((cycle) => {
                    const days = cycle.endDate
                      ? inclusiveDaysBetween(cycle.startDate, cycle.endDate)
                      : null;
                    return (
                      <li
                        key={cycle.id}
                        className="ruled-item flex items-center justify-between gap-2 py-2 text-sm"
                      >
                        <span>
                          {formatDateShortIndo(cycle.startDate)}
                          {cycle.endDate ? ` s.d. ${formatDateShortIndo(cycle.endDate)}` : ' (Berlangsung)'}
                        </span>
                        <span className="tabular text-xs font-semibold text-[var(--ink-muted)]">
                          {days !== null ? `${days} hari` : 'Aktif'}
                          {cycle.qadhaDaysRecorded > 0 ? ` \u00B7 Qadha ${cycle.qadhaDaysRecorded} hr` : ''}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </PaperCard>

          <PinSecurityCard />

          <PaperCard>
            <h2 className="font-display mb-3 mt-0 text-[1.08rem] font-semibold">
              Tampilan &amp; Identitas
            </h2>
            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" onClick={handleToggleTheme}>
                {theme === 'light' ? (
                  <Moon size={18} aria-hidden="true" />
                ) : (
                  <Sun size={18} aria-hidden="true" />
                )}
                <span>{theme === 'light' ? 'Ubah ke Malam Teduh' : 'Ubah ke Kertas Hangat'}</span>
              </Button>
              <Button variant="secondary" onClick={openBrandKit}>
                <Palette size={18} aria-hidden="true" />
                <span>Lihat Kit Merek Safa</span>
              </Button>
            </div>
          </PaperCard>
        </div>
      </div>

      {/* Super App Hub Modules */}
      <div>
        <h2 className="mb-2.5 text-sm font-bold text-[var(--ink-muted)]">
          Modul Rumah Tangga, Ibadah &amp; Jurnal
        </h2>
        <div className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => navigate('/keuangan?tab=zakat')}
            className="flex min-h-[76px] w-full items-center justify-between gap-3 rounded-[var(--r-card)] border border-[var(--border-control)] bg-[var(--bg-surface)] p-4 text-left transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--r-input)] bg-[var(--sage-soft)] text-[var(--sage)]">
                <MizanScaleIcon size={22} />
              </span>
              <div>
                <span className="block font-semibold text-[var(--ink-primary)]">
                  Kalkulator Zakat Maal &amp; Fitrah
                </span>
                <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                  Hitung nisab 85 gram emas dan catat penyaluran zakat secara offline
                </span>
              </div>
            </div>
            <StatusTag tone="safe">Buka</StatusTag>
          </button>

          <button
            type="button"
            onClick={() => navigate('/dapur')}
            className="flex min-h-[76px] w-full items-center justify-between gap-3 rounded-[var(--r-card)] border border-[var(--border-control)] bg-[var(--bg-surface)] p-4 text-left transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--r-input)] bg-[var(--sage-soft)] text-[var(--sage)]">
                <PantryJarIcon size={22} />
              </span>
              <div>
                <span className="block font-semibold text-[var(--ink-primary)]">
                  Stok Dapur &amp; Kulkas
                </span>
                <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                  Pantau kesegaran bahan kulkas dan sambungkan ke pos Belanja Dapur
                </span>
              </div>
            </div>
            <StatusTag tone="safe">Buka</StatusTag>
          </button>

          <button
            type="button"
            onClick={() => navigate('/tantangan')}
            className="flex min-h-[76px] w-full items-center justify-between gap-3 rounded-[var(--r-card)] border border-[var(--border-control)] bg-[var(--bg-surface)] p-4 text-left transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--r-input)] bg-[var(--accent-soft)] text-[var(--accent)]">
                <QadhaMoonIcon size={22} />
              </span>
              <div>
                <span className="block font-semibold text-[var(--ink-primary)]">
                  Tantangan 30 Hari &amp; Qadha Puasa
                </span>
                <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                  Tantangan Ramadan/hemat dan pencatat pelunasan puasa ganti
                </span>
              </div>
            </div>
            <StatusTag tone="safe">Buka</StatusTag>
          </button>

          <button
            type="button"
            onClick={() => navigate('/jurnal')}
            className="flex min-h-[76px] w-full items-center justify-between gap-3 rounded-[var(--r-card)] border border-[var(--border-control)] bg-[var(--bg-surface)] p-4 text-left transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--r-input)] bg-[var(--accent-soft)] text-[var(--accent)]">
                <JournalQuillIcon size={22} />
              </span>
              <div>
                <span className="block font-semibold text-[var(--ink-primary)]">
                  Kesejahteraan, Bacaan &amp; Target Tahunan
                </span>
                <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                  Minum air, tidur, suasana hati, daftar kitab, dan target tahunan
                </span>
              </div>
            </div>
            <StatusTag tone="safe">Buka</StatusTag>
          </button>
        </div>

        <h2 className="mb-2.5 text-sm font-bold text-[var(--ink-muted)]">
          Status Fase 4 &amp; Peta Fase 5
        </h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <PaperCard className="flex items-center justify-between gap-3 p-4">
            <div>
              <span className="block font-semibold">Akun &amp; Sinkronisasi Cloud</span>
              <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                Terhubung dengan Supabase untuk cadangan lintas perangkat
              </span>
            </div>
            <StatusTag tone="safe">Aktif</StatusTag>
          </PaperCard>

          <PaperCard className="flex items-center justify-between gap-3 p-4">
            <div>
              <span className="block font-semibold">Kunci PIN Keamanan</span>
              <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                Pengunci PIN 6 digit lokal &amp; tersinkron terenkripsi ke Supabase
              </span>
            </div>
            <StatusTag tone="safe">Aktif</StatusTag>
          </PaperCard>

          <PaperCard className="flex items-center justify-between gap-3 p-4">
            <div>
              <span className="block font-semibold">Acara Kajian &amp; Lingkar</span>
              <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                Pengelola acara majelis, grup tilawah, dan pustaka doa
              </span>
            </div>
            <StatusTag tone="soon">Fase 5</StatusTag>
          </PaperCard>
        </div>
      </div>
    </div>
  );
}
