import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowCounterClockwise, CheckCircle, Plus, Trash } from '@phosphor-icons/react';
import { db } from '@/db/db';
import type { ArabicFontScale, HafalanItem } from '@/db/types';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { ModalSheet } from '@/components/ui/ModalSheet';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { EmptyState, LoadingSkeleton } from '@/components/ui/StateViews';
import { EditorialIllustration } from '@/components/ui/EditorialIllustration';
import { useUiStore } from '@/stores/useUiStore';
import { createId } from '@/utils/id';
import { assetUrl } from '@/utils/asset';
import { formatDateShortIndo, toDateKey } from '@/utils/date';
import {
  DOA_MUSLIMAH_ITEMS,
  DZIKIR_ITEMS,
  TASBIH_PHRASES,
  type DoaMuslimahItem
} from './dzikirData';
import { calculateKhatamMetrics, isHafalanDueForReview } from './khatamUtils';

type IbadahTab = 'dzikir' | 'doa' | 'tasbih' | 'khatam';

const ARABIC_SIZE_CLASS: Record<ArabicFontScale, string> = {
  sm: 'text-[1.22rem]',
  md: 'text-[1.48rem]',
  lg: 'text-[1.82rem]'
};

function triggerGentleHaptic() {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(12);
    } catch {
      // Ignore if browser blocks vibration
    }
  }
}

export function IbadahPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: IbadahTab =
    rawTab === 'doa' || rawTab === 'tasbih' || rawTab === 'khatam' ? rawTab : 'dzikir';

  const pushToast = useUiStore((s) => s.pushToast);
  const arabicFontScale = useUiStore((s) => s.arabicFontScale);
  const setArabicFontScale = useUiStore((s) => s.setArabicFontScale);
  const todayKey = toDateKey();

  // Dzikir filters & live tap counts per item
  const [dzikirPeriod, setDzikirPeriod] = useState<'pagi' | 'petang'>(() =>
    new Date().getHours() < 15 ? 'pagi' : 'petang'
  );
  const [showLatin, setShowLatin] = useState(true);
  const [tapMap, setTapMap] = useState<Record<string, number>>({});

  // Doa filter
  const [doaCategory, setDoaCategory] = useState<'all' | DoaMuslimahItem['category']>('all');

  // Tasbih state
  const [tasbihPhraseId, setTasbihPhraseId] = useState(TASBIH_PHRASES[0].id);
  const [tasbihTarget, setTasbihTarget] = useState(33);
  const [tasbihSessionCount, setTasbihSessionCount] = useState(0);

  // Khatam & Hafalan modals
  const [khatamModalOpen, setKhatamModalOpen] = useState(false);
  const [kTitle, setKTitle] = useState("Khatam Al-Qur'an 30 Hari");
  const [kDays, setKDays] = useState('30');
  const [kPagesDraft, setKPagesDraft] = useState('4');

  const [hafalanModalOpen, setHafalanModalOpen] = useState(false);
  const [hSurah, setHSurah] = useState('');
  const [hAyah, setHAyah] = useState('');
  const [hError, setHError] = useState<string | null>(null);

  const todayDzikirLog = useLiveQuery(
    () => db.dzikirLogs.where('dateKey').equals(todayKey).first(),
    [todayKey]
  );
  const khatamPlans = useLiveQuery(() =>
    db.khatamPlans.filter((k) => k.deletedAt === null && k.isActive).toArray()
  );
  const hafalanItems = useLiveQuery(() =>
    db.hafalanItems.filter((h) => h.deletedAt === null).toArray()
  );

  if (khatamPlans === undefined || hafalanItems === undefined) {
    return <LoadingSkeleton label="Memuat bacaan dzikir, doa, dan target khatam..." />;
  }

  const completedDzikirIds = new Set(todayDzikirLog?.completedIds ?? []);
  const visibleDzikir = DZIKIR_ITEMS.filter(
    (d) => d.time === 'keduanya' || d.time === dzikirPeriod
  );

  const persistDzikirLog = async (patch: { completedIds?: string[]; addTasbih?: number }) => {
    const now = Date.now();
    const existing = await db.dzikirLogs.where('dateKey').equals(todayKey).first();
    if (existing) {
      await db.dzikirLogs.update(existing.id, {
        completedIds: patch.completedIds ?? existing.completedIds,
        tasbihCount: existing.tasbihCount + (patch.addTasbih ?? 0),
        updatedAt: now,
        syncStatus: 'pending'
      });
    } else {
      await db.dzikirLogs.add({
        id: createId(),
        dateKey: todayKey,
        tasbihCount: patch.addTasbih ?? 0,
        completedIds: patch.completedIds ?? [],
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });
    }
  };

  const handleTapDzikir = async (id: string, target: number) => {
    triggerGentleHaptic();
    const key = `${dzikirPeriod}-${id}`;
    const next = Math.min(target, (tapMap[key] ?? 0) + 1);
    setTapMap((prev) => ({ ...prev, [key]: next }));
    if (next >= target && !completedDzikirIds.has(key)) {
      const nextIds = [...completedDzikirIds, key];
      await persistDzikirLog({ completedIds: nextIds });
      pushToast('Alhamdulillah, bacaan dzikir selesai.', 'success');
    }
  };

  const handleResetDzikirItem = async (id: string) => {
    const key = `${dzikirPeriod}-${id}`;
    setTapMap((prev) => ({ ...prev, [key]: 0 }));
    if (completedDzikirIds.has(key)) {
      const nextIds = [...completedDzikirIds].filter((x) => x !== key);
      await persistDzikirLog({ completedIds: nextIds });
    }
  };

  const handleTasbihTap = async () => {
    triggerGentleHaptic();
    const next = tasbihSessionCount + 1;
    setTasbihSessionCount(next);
    await persistDzikirLog({ addTasbih: 1 });
    if (next === tasbihTarget) {
      pushToast(`Target ${tasbihTarget} kali tercapai. Alhamdulillah.`, 'success');
    }
  };

  const handleSetArabicScale = async (scale: ArabicFontScale) => {
    setArabicFontScale(scale);
    await db.preferences.update('profile', { arabicFontScale: scale, updatedAt: Date.now() });
  };

  const handleCreateKhatam = async (e: FormEvent) => {
    e.preventDefault();
    const days = Math.min(365, Math.max(7, Number.parseInt(kDays, 10) || 30));
    const now = Date.now();
    await db.khatamPlans.add({
      id: createId(),
      title: kTitle.trim() || `Khatam ${days} Hari`,
      targetDays: days,
      totalPages: 604,
      pagesRead: 0,
      startDate: todayKey,
      isActive: true,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setKhatamModalOpen(false);
    pushToast('Target Khatam Al-Qur\'an berhasil dibuat.', 'success');
  };

  const handleLogKhatamPages = async (planId: string, currentRead: number, total: number, delta: number) => {
    const nextRead = Math.min(total, Math.max(0, currentRead + delta));
    await db.khatamPlans.update(planId, {
      pagesRead: nextRead,
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
    if (nextRead >= total) {
      pushToast("MasyaAllah, target Khatam Al-Qur'an tercapai!", 'success');
    } else if (delta > 0) {
      pushToast(`+${delta} halaman tercatat (${nextRead}/${total} hal).`, 'success');
    }
  };

  const handleAddHafalan = async (e: FormEvent) => {
    e.preventDefault();
    if (!hSurah.trim()) {
      setHError('Tuliskan nama surat yang sedang dihafal atau diulang.');
      return;
    }
    const now = Date.now();
    await db.hafalanItems.add({
      id: createId(),
      surahName: hSurah.trim(),
      ayahRange: hAyah.trim() || 'Seluruh surat',
      status: 'menghafal',
      lastReviewedDate: todayKey,
      reviewCount: 1,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setHSurah('');
    setHAyah('');
    setHError(null);
    setHafalanModalOpen(false);
    pushToast('Catatan hafalan surat berhasil ditambahkan.', 'success');
  };

  const handleReviewHafalanToday = async (item: HafalanItem) => {
    await db.hafalanItems.update(item.id, {
      lastReviewedDate: todayKey,
      reviewCount: item.reviewCount + 1,
      status: 'lancar',
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
    pushToast(`Muraja'ah ${item.surahName} hari ini tercatat.`, 'success');
  };

  const selectedPhrase = TASBIH_PHRASES.find((p) => p.id === tasbihPhraseId) ?? TASBIH_PHRASES[0];
  const filteredDoa = DOA_MUSLIMAH_ITEMS.filter(
    (d) => doaCategory === 'all' || d.category === doaCategory
  );

  const activeKhatam = khatamPlans[0] ?? null;

  return (
    <div className="safa-page-enter space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="safa-h1">Dzikir &amp; Al-Qur&apos;an</h1>
          <p className="mb-0 mt-1 text-[0.84rem] text-[var(--ink-muted)]">
            Bacaan dzikir harian, doa khusus Muslimah, tasbih ketuk, dan target khatam offline
          </p>
        </div>

        {(activeTab === 'dzikir' || activeTab === 'doa') && (
          <div className="flex flex-wrap items-center gap-1.5">
            <div
              role="group"
              aria-label="Ukuran huruf Arab"
              className="inline-flex rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-surface)] p-0.5"
            >
              {(
                [
                  { id: 'sm', label: 'A-', aria: 'Huruf Arab kecil' },
                  { id: 'md', label: 'A', aria: 'Huruf Arab sedang' },
                  { id: 'lg', label: 'A+', aria: 'Huruf Arab besar' }
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-label={opt.aria}
                  aria-pressed={arabicFontScale === opt.id}
                  onClick={() => void handleSetArabicScale(opt.id)}
                  className={[
                    'min-h-[38px] min-w-[38px] rounded-[8px] px-2 text-xs font-bold transition-colors',
                    arabicFontScale === opt.id
                      ? 'bg-[var(--sage-soft)] text-[var(--sage)]'
                      : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]'
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-pressed={showLatin}
              onClick={() => setShowLatin((s) => !s)}
              className="min-h-[44px] rounded-[var(--r-input)] border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
            >
              {showLatin ? 'Sembunyikan Latin' : 'Tampilkan Latin'}
            </button>
          </div>
        )}
      </div>

      {/* Tablet-only subtabs (Mobile uses BottomNav; Desktop lg+ uses SideNav) */}
      <div
        role="tablist"
        aria-label="Bagian modul Dzikir dan Al-Qur'an"
        className="hidden gap-2 overflow-x-auto pb-1 sm:flex lg:hidden"
      >
        {(
          [
            { id: 'dzikir', label: 'Dzikir Pagi & Petang' },
            { id: 'doa', label: 'Doa Muslimah' },
            { id: 'tasbih', label: 'Tasbih Ketuk' },
            { id: 'khatam', label: 'Khatam & Hafalan' }
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setSearchParams(tab.id === 'dzikir' ? {} : { tab: tab.id })}
            className={[
              'min-h-[44px] shrink-0 rounded-[var(--r-input)] border px-3.5 py-2 text-sm font-semibold',
              activeTab === tab.id
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
            ].join(' ')}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ================= TAB 1: DZIKIR PAGI & PETANG ================= */}
      {activeTab === 'dzikir' && (() => {
        const doneCount = visibleDzikir.filter((d) =>
          completedDzikirIds.has(`${dzikirPeriod}-${d.id}`)
        ).length;
        const progressPct =
          visibleDzikir.length > 0 ? Math.round((doneCount / visibleDzikir.length) * 100) : 0;
        return (
        <div className="space-y-3">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div role="group" aria-label="Pilih waktu dzikir" className="flex gap-2">
                {(['pagi', 'petang'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={dzikirPeriod === p}
                    onClick={() => setDzikirPeriod(p)}
                    className={[
                      'min-h-[44px] rounded-[var(--r-input)] border px-4 py-1.5 text-sm font-semibold',
                      dzikirPeriod === p
                        ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage)]'
                        : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                    ].join(' ')}
                  >
                    {p === 'pagi' ? 'Dzikir Pagi' : 'Dzikir Petang'}
                  </button>
                ))}
              </div>
              <span className="tabular text-xs font-semibold text-[var(--ink-muted)]">
                Selesai hari ini: {doneCount}/{visibleDzikir.length} ({progressPct}%)
              </span>
            </div>
            <div
              className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full bg-[var(--sage)] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {visibleDzikir.map((item) => {
            const key = `${dzikirPeriod}-${item.id}`;
            const isDone = completedDzikirIds.has(key);
            const count = isDone ? item.targetCount : tapMap[key] ?? 0;
            return (
              <PaperCard key={key}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display m-0 text-[1.06rem] font-semibold">{item.title}</h2>
                  <StatusTag tone={isDone ? 'safe' : 'soon'}>
                    {isDone ? 'Selesai' : `Dibaca ${item.targetCount}x`}
                  </StatusTag>
                </div>

                <p
                  dir="rtl"
                  lang="ar"
                  className={`font-arabic my-3 rounded-[var(--r-input)] bg-[var(--bg-canvas)] px-4 py-3 text-right text-[var(--ink-primary)] ${ARABIC_SIZE_CLASS[arabicFontScale]}`}
                >
                  {item.arabic}
                </p>

                {showLatin && (
                  <p className="mb-1.5 mt-0 text-sm italic text-[var(--ink-muted)]">{item.latin}</p>
                )}
                <p className="mb-2 mt-0 text-sm text-[var(--ink-primary)]">{item.translation}</p>
                <p className="mb-3 mt-0 text-xs text-[var(--ink-muted)]">Rujukan: {item.source}</p>

                <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-3">
                  <Button
                    variant={isDone ? 'secondary' : 'primary'}
                    onClick={() => void handleTapDzikir(item.id, item.targetCount)}
                    disabled={isDone}
                    className="flex-1 sm:flex-none"
                  >
                    <CheckCircle size={17} aria-hidden="true" />
                    <span className="tabular">
                      {isDone
                        ? `Tuntas (${item.targetCount}/${item.targetCount})`
                        : `Ketuk Baca (${count}/${item.targetCount})`}
                    </span>
                  </Button>
                  {count > 0 && (
                    <Button
                      variant="ghost"
                      onClick={() => void handleResetDzikirItem(item.id)}
                    >
                      Ulangi
                    </Button>
                  )}
                </div>
              </PaperCard>
            );
          })}
        </div>
        );
      })()}

      {/* ================= TAB 2: DOA MUSLIMAH ================= */}
      {activeTab === 'doa' && (
        <div className="space-y-3">
          <div role="group" aria-label="Filter kategori doa" className="flex gap-2 overflow-x-auto pb-1">
            {(
              [
                { id: 'all', label: 'Semua Doa' },
                { id: 'haid_sakit', label: 'Nyeri Haid & Sehat' },
                { id: 'ketenangan', label: 'Ketenangan Hati' },
                { id: 'rumah_dapur', label: 'Rumah & Dapur' },
                { id: 'keluarga', label: 'Keluarga & Anak' },
                { id: 'safar', label: 'Perjalanan' }
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={doaCategory === cat.id}
                onClick={() => setDoaCategory(cat.id)}
                className={[
                  'min-h-[44px] shrink-0 rounded-[var(--r-input)] border px-3 py-1.5 text-sm font-semibold',
                  doaCategory === cat.id
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                ].join(' ')}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {filteredDoa.map((doa) => (
            <PaperCard key={doa.id}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display m-0 text-[1.06rem] font-semibold">{doa.title}</h2>
                <StatusTag tone="safe" showIcon={false}>
                  {doa.categoryLabel}
                </StatusTag>
              </div>
              <p
                dir="rtl"
                lang="ar"
                className={`font-arabic my-3 rounded-[var(--r-input)] bg-[var(--bg-canvas)] px-4 py-3 text-right text-[var(--ink-primary)] ${ARABIC_SIZE_CLASS[arabicFontScale]}`}
              >
                {doa.arabic}
              </p>
              {showLatin && (
                <p className="mb-1.5 mt-0 text-sm italic text-[var(--ink-muted)]">{doa.latin}</p>
              )}
              <p className="mb-2 mt-0 text-sm text-[var(--ink-primary)]">{doa.translation}</p>
              <p className="m-0 text-xs text-[var(--ink-muted)]">Rujukan: {doa.source}</p>
            </PaperCard>
          ))}
        </div>
      )}

      {/* ================= TAB 3: TASBIH KETUK ================= */}
      {activeTab === 'tasbih' && (
        <PaperCard className="mx-auto max-w-[540px] text-center">
          <div className="mb-3 flex flex-wrap justify-center gap-1.5" role="group" aria-label="Pilih bacaan tasbih">
            {TASBIH_PHRASES.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={tasbihPhraseId === p.id}
                onClick={() => {
                  setTasbihPhraseId(p.id);
                  setTasbihSessionCount(0);
                }}
                className={[
                  'min-h-[40px] rounded-[var(--r-input)] border px-3 py-1 text-xs font-semibold',
                  tasbihPhraseId === p.id
                    ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage)]'
                    : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                ].join(' ')}
              >
                {p.label}
              </button>
            ))}
          </div>

          <p dir="rtl" lang="ar" className="font-arabic my-2 text-2xl text-[var(--ink-primary)]">
            {selectedPhrase.arabic}
          </p>
          <p className="mb-4 mt-0 text-sm text-[var(--ink-muted)]">{selectedPhrase.label}</p>

          <button
            type="button"
            onClick={() => void handleTasbihTap()}
            aria-label={`Ketuk tasbih ${selectedPhrase.label}, hitungan saat ini ${tasbihSessionCount}`}
            className="mx-auto my-3 flex h-[176px] w-[176px] flex-col items-center justify-center rounded-full border-2 border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage)] transition-transform active:scale-95"
          >
            <span className="font-display tabular text-5xl font-semibold leading-none">
              {tasbihSessionCount}
            </span>
            <span className="tabular mt-2 text-xs font-semibold">
              Target {tasbihTarget}x &middot; Ketuk
            </span>
          </button>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {[33, 99, 100].map((target) => (
              <button
                key={target}
                type="button"
                aria-pressed={tasbihTarget === target}
                onClick={() => setTasbihTarget(target)}
                className={[
                  'min-h-[40px] rounded-[var(--r-tag)] border px-3 py-1 text-xs font-semibold tabular',
                  tasbihTarget === target
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-control)] bg-[var(--bg-surface)]'
                ].join(' ')}
              >
                Target {target}
              </button>
            ))}
            <Button variant="secondary" onClick={() => setTasbihSessionCount(0)}>
              <ArrowCounterClockwise size={16} aria-hidden="true" />
              <span>Nolkan Sesi</span>
            </Button>
          </div>

          <p className="tabular mb-0 mt-4 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--ink-muted)]">
            Total ketukan tasbih hari ini tersimpan di perangkat:{' '}
            <strong className="text-[var(--ink-primary)]">
              {todayDzikirLog?.tasbihCount ?? 0} kali
            </strong>
          </p>
        </PaperCard>
      )}

      {/* ================= TAB 4: KHATAM & MURAJA'AH HAFALAN ================= */}
      {activeTab === 'khatam' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
          {/* Khatam Tracker */}
          <PaperCard>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display m-0 text-[1.08rem] font-semibold">
                Target Khatam Al-Qur&apos;an
              </h2>
              <Button variant="secondary" onClick={() => setKhatamModalOpen(true)}>
                <Plus size={16} aria-hidden="true" />
                <span>{activeKhatam ? 'Buat Baru' : 'Mulai Target'}</span>
              </Button>
            </div>

            {!activeKhatam ? (
              <EmptyState
                title="Belum ada rencana khatam aktif"
                description="Tentukan target hari (misal 30 hari Ramadan atau 60 hari harian) dan Safa akan menghitung jumlah halaman per waktu sholat."
                actionLabel="Buat Rencana Khatam"
                onAction={() => setKhatamModalOpen(true)}
                illustration={
                  <EditorialIllustration
                    src={assetUrl('illustrations/kajian-quran.webp')}
                    alt="Ilustrasi Al-Qur'an terbuka di atas rehal kayu, buku kajian, tasbih, dan cangkir teh hangat"
                    width={630}
                    height={530}
                  />
                }
              />
            ) : (
              (() => {
                const m = calculateKhatamMetrics(activeKhatam);
                return (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <strong className="block text-base">{activeKhatam.title}</strong>
                        <span className="tabular text-xs text-[var(--ink-muted)]">
                          Saran ritme: {m.pagesPerDay} hal/hari ({m.pagesPerPrayer} hal tiap sholat
                          fardhu)
                        </span>
                      </div>
                      <StatusTag tone="safe">{m.percent}%</StatusTag>
                    </div>

                    <div
                      className="h-2.5 w-full overflow-hidden rounded bg-[var(--bg-subtle)]"
                      aria-hidden="true"
                    >
                      <div
                        className="h-full rounded bg-[var(--sage)] transition-all duration-200"
                        style={{ width: `${m.percent}%` }}
                      />
                    </div>

                    <p className="tabular m-0 text-sm text-[var(--ink-muted)]">
                      Terbaca <strong className="text-[var(--ink-primary)]">{activeKhatam.pagesRead}</strong>{' '}
                      dari {activeKhatam.totalPages} halaman &middot; Sisa {m.remainingPages} hal
                      &middot; Target selesai {formatDateShortIndo(m.estimatedEndDate)}
                    </p>

                    <div className="flex flex-wrap items-end gap-2 border-t border-[var(--border-hairline)] pt-3">
                      <div className="w-28">
                        <label htmlFor="khatam-add-pages" className="mb-1 block text-xs font-semibold">
                          Tambah halaman
                        </label>
                        <input
                          id="khatam-add-pages"
                          type="number"
                          min="1"
                          max="604"
                          className={INPUT_CLASS}
                          value={kPagesDraft}
                          onChange={(e) => setKPagesDraft(e.target.value)}
                        />
                      </div>
                      <Button
                        variant="primary"
                        onClick={() =>
                          void handleLogKhatamPages(
                            activeKhatam.id,
                            activeKhatam.pagesRead,
                            activeKhatam.totalPages,
                            Math.max(1, Number.parseInt(kPagesDraft, 10) || 1)
                          )
                        }
                      >
                        Catat Tilawah
                      </Button>
                    </div>
                  </div>
                );
              })()
            )}
          </PaperCard>

          {/* Muraja'ah Hafalan */}
          <PaperCard>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display m-0 text-[1.08rem] font-semibold">
                  Muraja&apos;ah Hafalan Surat
                </h2>
                <span className="text-xs text-[var(--ink-muted)]">
                  Surat yang belum diulang lebih dari 7 hari ditandai otomatis
                </span>
              </div>
              <Button variant="secondary" onClick={() => setHafalanModalOpen(true)}>
                <Plus size={16} aria-hidden="true" />
                <span>Tambah Surat</span>
              </Button>
            </div>

            {hafalanItems.length === 0 ? (
              <EmptyState
                title="Belum ada daftar surat hafalan"
                description="Catat surat Juz Amma atau surat pilihan yang sedang Anda hafal agar jadwal muraja'ah terjaga."
                actionLabel="Tambah Surat Pertama"
                onAction={() => setHafalanModalOpen(true)}
              />
            ) : (
              <ul className="ruled-list">
                {hafalanItems.map((item) => {
                  const due = isHafalanDueForReview(item, todayKey);
                  return (
                    <li
                      key={item.id}
                      className="ruled-item flex flex-wrap items-center justify-between gap-2 py-2.5"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{item.surahName}</span>
                          <StatusTag tone={due ? 'warn' : 'safe'} showIcon={false}>
                            {due ? "Perlu Muraja'ah" : 'Terjaga'}
                          </StatusTag>
                        </div>
                        <span className="tabular mt-0.5 block text-xs text-[var(--ink-muted)]">
                          Ayat {item.ayahRange} &middot; Terakhir diulang{' '}
                          {formatDateShortIndo(item.lastReviewedDate)} ({item.reviewCount}x)
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="secondary"
                          onClick={() => void handleReviewHafalanToday(item)}
                        >
                          Sudah Diulang
                        </Button>
                        <button
                          type="button"
                          onClick={() =>
                            void db.hafalanItems.update(item.id, {
                              deletedAt: Date.now(),
                              updatedAt: Date.now()
                            })
                          }
                          aria-label={`Hapus hafalan ${item.surahName}`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                        >
                          <Trash size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </PaperCard>
        </div>
      )}

      {/* Create Khatam Modal */}
      <ModalSheet
        open={khatamModalOpen}
        onClose={() => setKhatamModalOpen(false)}
        title="Buat Rencana Khatam Al-Qur'an"
      >
        <form onSubmit={handleCreateKhatam}>
          <FormField id="kh-title" label="Nama target khatam">
            <input
              id="kh-title"
              type="text"
              className={INPUT_CLASS}
              value={kTitle}
              onChange={(e) => setKTitle(e.target.value)}
            />
          </FormField>
          <FormField
            id="kh-days"
            label="Target selesai dalam berapa hari?"
            hint="Mushaf standar terdiri dari 604 halaman (30 Juz). Target 30 hari = ~20 hal/hari (4 hal per sholat)."
          >
            <input
              id="kh-days"
              type="number"
              min="7"
              max="365"
              className={INPUT_CLASS}
              value={kDays}
              onChange={(e) => setKDays(e.target.value)}
            />
          </FormField>
          <Button type="submit" fullWidth>
            Mulai Rencana Khatam
          </Button>
        </form>
      </ModalSheet>

      {/* Add Hafalan Modal */}
      <ModalSheet
        open={hafalanModalOpen}
        onClose={() => setHafalanModalOpen(false)}
        title="Tambah Surat Hafalan / Muraja'ah"
      >
        <form onSubmit={handleAddHafalan} noValidate>
          <FormField id="hf-surah" label="Nama surat" error={hError}>
            <input
              id="hf-surah"
              type="text"
              className={INPUT_CLASS}
              value={hSurah}
              onChange={(e) => setHSurah(e.target.value)}
              placeholder="Contoh: Al-Mulk, Ar-Rahman, An-Naba"
            />
          </FormField>
          <FormField id="hf-ayah" label="Rentang ayat (opsional)">
            <input
              id="hf-ayah"
              type="text"
              className={INPUT_CLASS}
              value={hAyah}
              onChange={(e) => setHAyah(e.target.value)}
              placeholder="Contoh: 1-30"
            />
          </FormField>
          <Button type="submit" fullWidth>
            Simpan ke Daftar Hafalan
          </Button>
        </form>
      </ModalSheet>
    </div>
  );
}
