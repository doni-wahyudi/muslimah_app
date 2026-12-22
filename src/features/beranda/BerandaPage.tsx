import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, ArrowRight, Timer, Eye, EyeSlash, Heart, Sun, Moon, Clock, MoonStars } from '@phosphor-icons/react';
import { HaidCrescentLeafIcon, MihrabArchIcon } from '@/components/icons/SafaIcons';
import { AnimatedCheck } from '@/components/ui/AnimatedCheck';
import { EditorialIllustration } from '@/components/ui/EditorialIllustration';
import { db } from '@/db/db';
import { DEFAULT_PREFERENCES } from '@/db/seed';
import { ROUTINE_ZONES } from '@/db/types';
import { MihrabCard, PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { EmptyState, LoadingSkeleton } from '@/components/ui/StateViews';
import { useUiStore } from '@/stores/useUiStore';
import { assetUrl } from '@/utils/asset';
import { calculateDailyPrayers } from '@/utils/prayer';
import { formatDateIndo, formatDateShortIndo, formatHijriIndo, toDateKey } from '@/utils/date';
import { formatRupiahDiscreet } from '@/utils/currency';
import { getTimeOfDayMood, type PrayerBannerMode } from '@/utils/timeOfDay';
import { getActiveHaidCycle, getHaidFiqhInsight, MANDI_WAJIB_STEPS, toggleHaidMode } from '@/features/rencana/haidService';
import { getSunnahFastReminder } from '@/utils/sunnahFast';
import { getRamadanCountdown } from '@/utils/hijriCalendar';
import { ModalSheet } from '@/components/ui/ModalSheet';
import {
  calculateCategoryBudgets,
  calculateWalletBalance,
  getSalaryCycle,
  getUpcomingBills
} from '@/features/keuangan/financeMath';
import { getUrgentPantryItems } from '@/features/dapur/pantryUtils';
import { getQadhaSummary } from '@/features/dapur/qadhaUtils';
import { ModuleLauncherGrid } from './ModuleLauncherGrid';
import { InstallPwaCard } from '@/components/ui/InstallPwaCard';

export function BerandaPage() {
  const navigate = useNavigate();
  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const pushToast = useUiStore((s) => s.pushToast);
  const hideBalances = useUiStore((s) => s.hideBalances);
  const setHideBalances = useUiStore((s) => s.setHideBalances);

  const [now, setNow] = useState(() => new Date());
  const [mandiGuideOpen, setMandiGuideOpen] = useState(false);
  const [lastCycleDays, setLastCycleDays] = useState<number | null>(null);
  const [bannerMode, setBannerMode] = useState<PrayerBannerMode>(() => {
    try {
      const saved = window.localStorage.getItem('safa-prayer-banner-mode');
      if (saved === 'pagi' || saved === 'senja' || saved === 'malam' || saved === 'auto') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'auto';
  });
  const todayKey = toDateKey(now);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const prefs = useLiveQuery(() => db.preferences.get('profile'));
  const routines = useLiveQuery(() =>
    db.dailyRoutines.filter((r) => r.deletedAt === null && r.isActive).toArray()
  );
  const todayLogs = useLiveQuery(
    () =>
      db.routineLogs
        .where('dateKey')
        .equals(todayKey)
        .filter((l) => l.deletedAt === null)
        .toArray(),
    [todayKey]
  );
  const todayTasks = useLiveQuery(
    () =>
      db.tasks
        .where('dateKey')
        .equals(todayKey)
        .filter((t) => t.deletedAt === null)
        .toArray(),
    [todayKey]
  );
  const haidCycles = useLiveQuery(() =>
    db.haidCycles.filter((c) => c.deletedAt === null).toArray()
  );
  const todayFocus = useLiveQuery(
    () =>
      db.focusSessions
        .where('dateKey')
        .equals(todayKey)
        .filter((f) => f.deletedAt === null && f.mode === 'focus')
        .toArray(),
    [todayKey]
  );

  // Phase 2 live finance hooks
  const wallets = useLiveQuery(() => db.wallets.filter((w) => w.deletedAt === null).toArray());
  const categories = useLiveQuery(() =>
    db.categories.filter((c) => c.deletedAt === null).toArray()
  );
  const transactions = useLiveQuery(() =>
    db.transactions.filter((t) => t.deletedAt === null).toArray()
  );
  const transfers = useLiveQuery(() =>
    db.walletTransfers.filter((t) => t.deletedAt === null).toArray()
  );
  const bills = useLiveQuery(() =>
    db.billReminders.filter((b) => b.deletedAt === null && b.isActive).toArray()
  );
  const pantryItems = useLiveQuery(() =>
    db.pantryItems.filter((p) => p.deletedAt === null).toArray()
  );
  const qadhaEntries = useLiveQuery(() =>
    db.qadhaFasts.filter((q) => q.deletedAt === null).toArray()
  );

  const activePrefs = prefs ?? DEFAULT_PREFERENCES;
  const prayerSchedule = useMemo(
    () => calculateDailyPrayers(activePrefs.lat, activePrefs.lng, now),
    [activePrefs.lat, activePrefs.lng, now]
  );
  const ramadanCountdown = useMemo(() => getRamadanCountdown(todayKey), [todayKey]);

  const isLoading =
    routines === undefined ||
    todayLogs === undefined ||
    todayTasks === undefined ||
    haidCycles === undefined ||
    wallets === undefined ||
    categories === undefined ||
    transactions === undefined ||
    transfers === undefined ||
    bills === undefined;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <LoadingSkeleton label="Memuat jadwal sholat dan catatan hari ini dari perangkat..." />
        <LoadingSkeleton label="Menyiapkan prioritas harian dan ringkasan anggaran..." />
      </div>
    );
  }

  const activeHaid = getActiveHaidCycle(haidCycles);
  const haidActive = Boolean(activeHaid);
  const haidInsight = getHaidFiqhInsight(activeHaid, haidCycles, todayKey);
  const lowEnergyMode = Boolean(activePrefs.lowEnergyMode);
  const sunnahFast = getSunnahFastReminder(todayKey, haidActive);

  const completedRoutineIds = new Set(
    todayLogs.filter((l) => l.completed).map((l) => l.routineId)
  );
  const routineDoneCount = routines.filter((r) => completedRoutineIds.has(r.id)).length;
  const routinePct =
    routines.length > 0 ? Math.round((routineDoneCount / routines.length) * 100) : 0;

  const prioritizedTasks = [...todayTasks]
    .sort((a, b) => Number(b.isPriority) - Number(a.isPriority) || a.createdAt - b.createdAt)
    .slice(0, lowEnergyMode ? 1 : 3);
  const priorityDoneCount = prioritizedTasks.filter((t) => t.completed).length;

  const focusMinutesToday = (todayFocus ?? []).reduce((sum, s) => sum + s.durationMinutes, 0);
  const zoneLabelMap = Object.fromEntries(ROUTINE_ZONES.map((z) => [z.id, z.label]));

  // Live Finance Summary
  const activeCycle = getSalaryCycle(todayKey, activePrefs.salaryDay);
  const cycleTx = transactions.filter(
    (t) => t.dateKey >= activeCycle.startKey && t.dateKey <= activeCycle.endKey
  );
  const totalBalance = wallets.reduce(
    (sum, w) => sum + calculateWalletBalance(w, transactions, transfers),
    0
  );
  const cycleOutflow = cycleTx
    .filter((t) => t.type !== 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const budgets = calculateCategoryBudgets(categories, cycleTx);
  const totalBudgetLimit = budgets.reduce((sum, b) => sum + b.limit, 0);
  const totalBudgetSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
  const budgetPct =
    totalBudgetLimit > 0 ? Math.round((totalBudgetSpent / totalBudgetLimit) * 100) : 0;
  const budgetTone: 'safe' | 'warn' | 'over' =
    budgetPct > 100 ? 'over' : budgetPct >= 80 ? 'warn' : 'safe';
  const budgetStatusLabel =
    budgetTone === 'over'
      ? 'Melebihi batas'
      : budgetTone === 'warn'
        ? 'Mendekati batas'
        : 'Aman';

  const soonBills = getUpcomingBills(bills, todayKey)
    .filter((b) => !b.isPaidThisMonth && b.daysUntilDue <= 7)
    .slice(0, 3);
  const urgentPantry = getUrgentPantryItems(pantryItems ?? [], todayKey).slice(0, 3);
  const qadhaSummary = getQadhaSummary(qadhaEntries ?? [], haidCycles);

  const handleToggleHaid = async () => {
    const res = await toggleHaidMode({ todayKey });
    if (res.active) {
      pushToast('Mode Haid aktif. Rutinitas sholat dan puasa dijeda dengan tenang.', 'success');
    } else {
      setLastCycleDays(res.durationDays ?? 1);
      setMandiGuideOpen(true);
      pushToast(
        `Mode Haid selesai (${res.durationDays ?? 1} hari tercatat di riwayat).`,
        'success'
      );
    }
  };

  const handleToggleLowEnergy = async () => {
    const next = !lowEnergyMode;
    await db.preferences.update('profile', {
      lowEnergyMode: next,
      updatedAt: Date.now()
    });
    pushToast(
      next
        ? 'Mode Hari Berat aktif. Fokuskan pada ibadah wajib dan 1 langkah ringan saja.'
        : 'Mode Hari Berat dinonaktifkan. Daftar penuh ditampilkan kembali.'
    );
  };

  const handleToggleHideBalances = async () => {
    const next = !hideBalances;
    setHideBalances(next);
    await db.preferences.update('profile', {
      hideBalances: next,
      updatedAt: Date.now()
    });
    pushToast(
      next ? 'Nominal keuangan disembunyikan untuk privasi.' : 'Nominal keuangan ditampilkan kembali.'
    );
  };

  const handleToggleTask = async (taskId: string, nextCompleted: boolean) => {
    await db.tasks.update(taskId, {
      completed: nextCompleted,
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
  };

  const handleCycleBannerMode = () => {
    const order: PrayerBannerMode[] = ['auto', 'pagi', 'senja', 'malam'];
    const next = order[(order.indexOf(bannerMode) + 1) % order.length];
    setBannerMode(next);
    try {
      window.localStorage.setItem('safa-prayer-banner-mode', next);
    } catch {
      // ignore storage errors
    }
  };

  const hijriStr = formatHijriIndo(now);
  const todMood = getTimeOfDayMood(now, prayerSchedule, bannerMode);
  const bannerScrimClass =
    todMood.period === 'malam'
      ? 'safa-prayer-scrim-malam'
      : todMood.period === 'senja'
        ? 'safa-prayer-scrim-senja'
        : 'safa-prayer-scrim-light';
  const bannerModeLabel =
    bannerMode === 'auto'
      ? `Otomatis (${todMood.labelShort})`
      : bannerMode === 'pagi'
        ? 'Pagi'
        : bannerMode === 'senja'
          ? 'Senja'
          : 'Malam';

  return (
    <div className="safa-page-enter">
      {/* Header Greeting & Comfort Switches */}
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2.5">
        <div>
          <h1 className="safa-h1">Assalamu&apos;alaikum, {activePrefs.displayName}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.82rem] text-[var(--ink-muted)]">
            <span>{formatDateIndo(now)}</span>
            {hijriStr && (
              <>
                <span aria-hidden="true">&middot;</span>
                <button
                  type="button"
                  onClick={() => navigate('/rencana?tab=kalender')}
                  aria-label={`${hijriStr}. Buka Kalender Hijriah`}
                  className="border-0 bg-transparent p-0 text-[0.82rem] font-medium text-[var(--ink-muted)] underline decoration-[var(--border-control)] decoration-dotted underline-offset-4 transition-colors hover:text-[var(--sage)] hover:decoration-[var(--sage)]"
                >
                  {hijriStr}
                </button>
              </>
            )}
            <span aria-hidden="true">&middot;</span>
            <span>{todMood.greetingLabel}</span>
            {ramadanCountdown && (
              <button
                type="button"
                onClick={() => navigate('/rencana?tab=kalender')}
                aria-label={`${ramadanCountdown.label}. Ketuk untuk membuka Kalender Hijriah`}
                title={ramadanCountdown.label}
                className="inline-flex min-h-[26px] items-center gap-1 rounded-[var(--r-tag)] border border-[var(--warning)]/35 bg-[var(--warning-soft)] px-2 py-0.5 text-[0.72rem] font-semibold leading-none text-[var(--warning)] transition-colors hover:border-[var(--warning)]/65"
              >
                <MoonStars size={12} weight="fill" aria-hidden="true" />
                <span className="tabular">{ramadanCountdown.shortLabel}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleHaid}
            aria-pressed={haidActive}
            className={[
              'inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--r-btn)] border px-3 py-1.5 text-[0.8125rem] font-semibold transition-colors',
              haidActive
                ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage)]'
                : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)]'
            ].join(' ')}
          >
            <HaidCrescentLeafIcon size={17} />
            <span>{haidActive ? 'Mode Haid: Aktif' : 'Mode Haid: Nonaktif'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleToggleLowEnergy()}
            aria-pressed={lowEnergyMode}
            className={[
              'inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--r-btn)] border px-3 py-1.5 text-[0.8125rem] font-semibold transition-colors',
              lowEnergyMode
                ? 'border-[var(--calm)] bg-[var(--calm-soft)] text-[var(--calm)]'
                : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)]'
            ].join(' ')}
          >
            <Heart size={16} weight={lowEnergyMode ? 'duotone' : 'regular'} aria-hidden="true" />
            <span>{lowEnergyMode ? 'Mode Hari Berat: Aktif' : 'Hari Berat?'}</span>
          </button>
        </div>
      </div>

      {/* Installable PWA prompt banner (shown only when installable or iOS Safari) */}
      <InstallPwaCard compact />

      {/* Identity Motif: Scenic Adaptive Mihrab Prayer Banner */}
      <MihrabCard className="mb-3.5 px-3.5 pb-3.5 pt-3.5 sm:px-4 sm:pb-4 sm:pt-4">
        <div
          className={[
            'safa-prayer-banner rounded-[var(--r-btn)] border border-[var(--border-hairline)]',
            todMood.isDarkSurface ? 'safa-prayer-banner-dark border-[#3A474B]' : ''
          ]
            .filter(Boolean)
            .join(' ')}
          style={{
            backgroundImage: `url(${assetUrl(todMood.bannerBgPath)})`
          }}
        >
          <div className={`${bannerScrimClass} p-3.5 sm:p-4`}>
            <div className="grid grid-cols-[minmax(0,1fr)_82px] items-center gap-3 md:grid-cols-[minmax(0,1.45fr)_154px]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="safa-prayer-muted inline-flex items-center gap-1.5 text-xs font-medium">
                      <MihrabArchIcon
                        size={15}
                        className={
                          todMood.isDarkSurface
                            ? 'shrink-0 text-[#E8C88A]'
                            : 'shrink-0 text-[var(--accent)]'
                        }
                      />
                      <span className="truncate">
                        Waktu sholat berikutnya ({activePrefs.cityName})
                      </span>
                    </span>
                    <div className="mt-1 flex flex-wrap items-baseline gap-2">
                      <span className="font-display tabular text-[1.42rem] font-semibold leading-tight sm:text-[1.68rem]">
                        {prayerSchedule.nextPrayer.label} {prayerSchedule.nextPrayer.formatted}
                      </span>
                      {prayerSchedule.nextPrayer.isTomorrow && (
                        <span className="safa-prayer-muted text-xs font-medium">(Esok)</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusTag tone="safe">{prayerSchedule.nextPrayer.countdownText}</StatusTag>
                    <button
                      type="button"
                      onClick={handleCycleBannerMode}
                      aria-label={`Suasana latar waktu sholat: ${bannerModeLabel}. Ketuk untuk mengganti`}
                      title={`Suasana latar: ${bannerModeLabel}`}
                      className={[
                        'inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--r-tag)] border px-2.5 py-1 text-xs font-semibold backdrop-blur-sm transition-colors sm:min-h-[32px]',
                        todMood.isDarkSurface
                          ? 'border-white/25 bg-[#161E21]/65 text-[#F5EFE6] hover:bg-[#161E21]/85'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]'
                      ].join(' ')}
                    >
                      {todMood.period === 'malam' ? (
                        <Moon size={12} weight="fill" aria-hidden="true" />
                      ) : bannerMode === 'auto' ? (
                        <Clock size={12} weight="bold" aria-hidden="true" />
                      ) : (
                        <Sun size={12} weight="fill" aria-hidden="true" />
                      )}
                      <span>{bannerModeLabel}</span>
                    </button>
                  </div>
                </div>

                {/* Desktop/Tablet 5-slot prayer strip inside scenic banner */}
                <div
                  aria-label="Jadwal 5 waktu sholat hari ini"
                  className="mt-3 hidden grid-cols-5 gap-1.5 sm:grid"
                >
                  {prayerSchedule.slots.map((slot) => (
                    <div
                      key={slot.id}
                      className={[
                        'rounded-[var(--r-input)] border px-1 py-1.5 text-center backdrop-blur-sm',
                        slot.isNext
                          ? todMood.isDarkSurface
                            ? 'border-[#E8C88A] bg-[#E8C88A]/20 text-[#FFF8E8]'
                            : 'border-[var(--accent)] bg-[var(--accent-soft)]/95 text-[var(--accent)]'
                          : todMood.isDarkSurface
                            ? 'border-white/15 bg-[#161E21]/55 text-[#F5EFE6]'
                            : 'border-white/60 bg-[var(--bg-surface)]/80 text-[var(--ink-primary)]'
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'block text-xs',
                          slot.isNext
                            ? 'font-bold'
                            : todMood.isDarkSurface
                              ? 'font-medium text-[#D8CFC2]'
                              : 'font-medium text-[var(--ink-muted)]'
                        ].join(' ')}
                      >
                        {slot.label}
                      </span>
                      <span className="tabular mt-0.5 block text-[0.82rem] font-semibold">
                        {slot.formatted}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <EditorialIllustration
                src={assetUrl('illustrations/beranda-morning.webp')}
                alt="Ilustrasi anime Muslimah Safa menulis di buku harian sambil ditemani teh hangat"
                width={599}
                height={799}
                priority
                ambientMotion
                className="mx-auto w-full max-w-[80px] md:max-w-[150px]"
              />
            </div>

            {/* Mobile 5-slot prayer strip inside scenic banner */}
            <div
              aria-label="Jadwal 5 waktu sholat hari ini (ponsel)"
              className="mt-2.5 grid grid-cols-5 gap-1 sm:hidden"
            >
              {prayerSchedule.slots.map((slot) => (
                <div
                  key={slot.id}
                  className={[
                    'rounded-[var(--r-input)] border px-0.5 py-1.5 text-center backdrop-blur-sm',
                    slot.isNext
                      ? todMood.isDarkSurface
                        ? 'border-[#E8C88A] bg-[#E8C88A]/20 text-[#FFF8E8]'
                        : 'border-[var(--accent)] bg-[var(--accent-soft)]/95 text-[var(--accent)]'
                      : todMood.isDarkSurface
                        ? 'border-white/15 bg-[#161E21]/55 text-[#F5EFE6]'
                        : 'border-white/60 bg-[var(--bg-surface)]/80 text-[var(--ink-primary)]'
                  ].join(' ')}
                >
                  <span
                    className={[
                      'block text-[0.7rem]',
                      slot.isNext
                        ? 'font-bold'
                        : todMood.isDarkSurface
                          ? 'font-medium text-[#D8CFC2]'
                          : 'font-medium text-[var(--ink-muted)]'
                    ].join(' ')}
                  >
                    {slot.label}
                  </span>
                  <span className="tabular mt-0.5 block text-[0.78rem] font-semibold">
                    {slot.formatted}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Unified compact contextual status strip (Haid / Puasa Sunnah / Mode Hari Berat) */}
        {(haidInsight || sunnahFast || lowEnergyMode) && (
          <div className="mt-2.5 space-y-2 border-t border-[var(--border-hairline)] pt-2.5">
            {haidInsight && (
              <div
                role="status"
                className={[
                  'rounded-[var(--r-input)] border px-3 py-2 text-xs leading-relaxed text-[var(--ink-primary)] sm:text-sm',
                  haidInsight.exceedsMaxHaidDays
                    ? 'border-[var(--warning)] bg-[var(--warning-soft)]'
                    : 'border-[var(--sage)]/40 bg-[var(--sage-soft)]'
                ].join(' ')}
              >
                <strong
                  className={
                    haidInsight.exceedsMaxHaidDays ? 'text-[var(--warning)]' : 'text-[var(--sage)]'
                  }
                >
                  {haidInsight.statusHeadline}.
                </strong>{' '}
                {haidInsight.guidanceText}
              </div>
            )}

            {sunnahFast && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:text-sm"
              >
                <div>
                  <strong className="text-[var(--sage)]">
                    {sunnahFast.isTomorrow ? 'Pengingat Esok: ' : 'Sunnah Hari Ini: '}
                    {sunnahFast.name}
                  </strong>
                  <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                    {sunnahFast.note}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <Button variant="ghost" onClick={() => navigate('/rencana?tab=kalender')}>
                    Kalender
                  </Button>
                  <Button variant="ghost" onClick={() => navigate('/ibadah?tab=doa')}>
                    Buka Doa &amp; Dzikir
                  </Button>
                </div>
              </div>
            )}

            {lowEnergyMode && (
              <div
                role="status"
                className="rounded-[var(--r-input)] border border-[var(--calm)]/40 bg-[var(--calm-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--ink-primary)] sm:text-sm"
              >
                <strong className="text-[var(--calm)]">Mode Hari Berat aktif.</strong> Tidak apa-apa
                melambat hari ini. Safa menyederhanakan tampilan menjadi 1 prioritas utama dan ibadah
                pokok agar Anda bisa bernapas lebih lega.
              </div>
            )}
          </div>
        )}
      </MihrabCard>

      {/* Super App Home Screen Icon Launcher Grid */}
      <ModuleLauncherGrid />

      {/* Main asymmetric workspace on desktop */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start">
        {/* Left: Today's Priorities */}
        <PaperCard>
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display m-0 text-[1.08rem] font-semibold">Prioritas Hari Ini</h2>
              <span className="text-[0.8125rem] text-[var(--ink-muted)]">
                {prioritizedTasks.length > 0
                  ? `${priorityDoneCount} dari ${prioritizedTasks.length} selesai`
                  : 'Maksimal 3 fokus utama agar hari terasa lapang'}
              </span>
            </div>
            <Button variant="ghost" onClick={() => navigate('/rencana?tab=mingguan')}>
              Buka Pekan Ini
            </Button>
          </div>

          {prioritizedTasks.length === 0 ? (
            <EmptyState
              title="Belum ada tugas prioritas hari ini"
              description="Tuliskan 1 sampai 3 hal terpenting yang ingin Anda selesaikan hari ini agar langkah terasa tenang."
              actionLabel="Tambah Tugas Hari Ini"
              onAction={() => openQuickAdd('tugas')}
            />
          ) : (
            <>
              <ul className="ruled-list">
                {prioritizedTasks.map((task) => (
                  <li key={task.id} className="ruled-item py-2">
                    <label
                      htmlFor={`beranda-task-${task.id}`}
                      className="flex min-h-[44px] items-start gap-3 py-1"
                    >
                      <AnimatedCheck
                        id={`beranda-task-${task.id}`}
                        checked={task.completed}
                        onChange={(next) => void handleToggleTask(task.id, next)}
                      />
                      <span className="min-w-0 flex-1">
                        <span
                          className={[
                            'block break-words font-medium',
                            task.completed ? 'text-[var(--ink-muted)] line-through' : ''
                          ].join(' ')}
                        >
                          {task.title}
                        </span>
                        <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                          {zoneLabelMap[task.zone] ?? task.zone}
                          {task.isPriority ? ' \u00B7 Prioritas utama' : ''}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              <div className="mt-3 pt-2">
                <Button variant="secondary" onClick={() => openQuickAdd('tugas')}>
                  <Plus size={18} aria-hidden="true" />
                  <span>Tambah tugas lain</span>
                </Button>
              </div>
            </>
          )}
        </PaperCard>

        {/* Right: Live Finance Pulse + Routines + Upcoming Bills */}
        <div className="flex flex-col gap-4">
          <PaperCard>
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display m-0 text-[1.08rem] font-semibold">Denyut Keuangan</h2>
                <span className="text-xs text-[var(--ink-muted)]">{activeCycle.label}</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handleToggleHideBalances()}
                  aria-pressed={hideBalances}
                  aria-label={
                    hideBalances ? 'Tampilkan nominal saldo' : 'Sembunyikan nominal saldo'
                  }
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--ink-muted)] hover:border-[var(--border-control)] hover:text-[var(--ink-primary)]"
                >
                  {hideBalances ? (
                    <EyeSlash size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
                <Button variant="ghost" onClick={() => navigate('/keuangan')}>
                  Buka Keuangan
                </Button>
              </div>
            </div>

            <span className="block text-xs text-[var(--ink-muted)]">
              Total saldo seluruh dompet
            </span>
            <p className="safa-figure mb-2 mt-0.5">
              {formatRupiahDiscreet(totalBalance, hideBalances)}
            </p>

            {totalBudgetLimit > 0 ? (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="tabular text-xs text-[var(--ink-muted)]">
                    Anggaran terpakai {budgetPct}% (
                    {formatRupiahDiscreet(totalBudgetSpent, hideBalances)} /{' '}
                    {formatRupiahDiscreet(totalBudgetLimit, hideBalances)})
                  </span>
                  <StatusTag tone={budgetTone}>{budgetStatusLabel}</StatusTag>
                </div>
                <div
                  className="mt-1.5 h-2 w-full overflow-hidden rounded bg-[var(--bg-subtle)]"
                  aria-hidden="true"
                >
                  <div
                    className={[
                      'h-full rounded transition-all duration-200',
                      budgetTone === 'over'
                        ? 'bg-[var(--danger)]'
                        : budgetTone === 'warn'
                          ? 'bg-[var(--warning)]'
                          : 'bg-[var(--sage)]'
                    ].join(' ')}
                    style={{ width: `${Math.min(100, budgetPct)}%` }}
                  />
                </div>
              </div>
            ) : (
              <p className="tabular mb-3 mt-0 text-xs text-[var(--ink-muted)]">
                Pengeluaran siklus ini:{' '}
                <strong>{formatRupiahDiscreet(cycleOutflow, hideBalances)}</strong>. Atur batas pos
                anggaran di halaman Keuangan untuk memantau persentase pemakaian.
              </p>
            )}

            <div className="mt-3 pt-2">
              <Button
                variant="secondary"
                onClick={() => openQuickAdd('transaksi', 'expense')}
              >
                <Plus size={16} aria-hidden="true" />
                <span>Catat Pengeluaran</span>
              </Button>
            </div>
          </PaperCard>

          <PaperCard>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display m-0 text-[1.08rem] font-semibold">
                  Rutinitas Ibadah &amp; Harian
                </h2>
                <span className="text-[0.8125rem] text-[var(--ink-muted)]">
                  Tersusun mengikuti 5 waktu sholat
                </span>
              </div>
              <StatusTag tone="safe">{routinePct}%</StatusTag>
            </div>

            <p className="tabular mb-2 mt-1 text-sm text-[var(--ink-primary)]">
              <strong>{routineDoneCount}</strong> dari <strong>{routines.length}</strong> rutinitas
              hari ini selesai.
            </p>
            <div
              className="h-2 w-full overflow-hidden rounded bg-[var(--bg-subtle)]"
              aria-hidden="true"
            >
              <div
                className="h-full rounded bg-[var(--sage)] transition-all duration-200"
                style={{ width: `${routinePct}%` }}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                <Timer size={16} aria-hidden="true" />
                Fokus hari ini:{' '}
                <strong className="tabular text-[var(--ink-primary)]">
                  {focusMinutesToday} menit
                </strong>
              </span>
              <Button variant="ghost" onClick={() => navigate('/rencana')}>
                <span>Lanjutkan Rutinitas</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Button>
            </div>
          </PaperCard>

          {(soonBills.length > 0 || urgentPantry.length > 0 || qadhaSummary.remaining > 0) && (
            <PaperCard>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="font-display m-0 text-[1.08rem] font-semibold">Pengingat Dekat</h2>
                <span className="text-xs text-[var(--ink-muted)]">Keuangan, Dapur &amp; Ibadah</span>
              </div>
              <ul className="ruled-list">
                {soonBills.map((item) => (
                  <li
                    key={item.bill.id}
                    className="ruled-item flex items-center justify-between gap-2 py-2"
                  >
                    <div>
                      <span className="block text-sm font-medium">{item.bill.name}</span>
                      <span className="tabular text-xs text-[var(--ink-muted)]">
                        {formatRupiahDiscreet(item.bill.amount, hideBalances)} &middot;{' '}
                        {formatDateShortIndo(item.dueDateKey)}
                      </span>
                    </div>
                    <StatusTag tone={item.isOverdue ? 'over' : 'warn'}>
                      {item.isOverdue ? 'Lewat tempo' : `${item.daysUntilDue} hr lagi`}
                    </StatusTag>
                  </li>
                ))}
                {urgentPantry.map(({ item, freshness }) => (
                  <li
                    key={item.id}
                    className="ruled-item flex items-center justify-between gap-2 py-2"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => navigate('/dapur')}
                        className="border-0 bg-transparent p-0 text-left text-sm font-medium underline underline-offset-2"
                      >
                        {item.name} ({item.storageLocation})
                      </button>
                      <span className="block text-xs text-[var(--ink-muted)]">
                        Stok dapur perlu segera diolah
                      </span>
                    </div>
                    <StatusTag tone={freshness.tone}>{freshness.label}</StatusTag>
                  </li>
                ))}
                {qadhaSummary.remaining > 0 && (
                  <li className="ruled-item flex items-center justify-between gap-2 py-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => navigate('/tantangan?tab=qadha')}
                        className="border-0 bg-transparent p-0 text-left text-sm font-medium underline underline-offset-2"
                      >
                        Tanggungan Qadha Puasa
                      </button>
                      <span className="block text-xs text-[var(--ink-muted)]">
                        Selesai {qadhaSummary.totalCompleted} dari {qadhaSummary.totalOwed} hari
                      </span>
                    </div>
                    <StatusTag tone="warn">Sisa {qadhaSummary.remaining} hr</StatusTag>
                  </li>
                )}
              </ul>
            </PaperCard>
          )}
        </div>
      </div>

      {/* Panduan Ringkas Mandi Wajib saat Mode Haid berakhir */}
      <ModalSheet
        open={mandiGuideOpen}
        onClose={() => setMandiGuideOpen(false)}
        title="Alhamdulillah, Masa Haid Selesai"
      >
        <p className="mt-0 text-sm text-[var(--ink-muted)]">
          Siklus selama <strong>{lastCycleDays ?? 1} hari</strong> telah tersimpan pribadi di
          perangkat Anda. Berikut panduan ringkas mandi wajib (ghusl):
        </p>
        <ol className="mb-4 space-y-2 pl-5 text-sm text-[var(--ink-primary)]">
          {MANDI_WAJIB_STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => setMandiGuideOpen(false)}>
            Tutup Panduan
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setMandiGuideOpen(false);
              navigate('/tantangan?tab=qadha');
            }}
          >
            Cek Catatan Qadha Puasa
          </Button>
        </div>
      </ModalSheet>
    </div>
  );
}
