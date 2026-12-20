import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Minus, Plus, Trash } from '@phosphor-icons/react';
import { db } from '@/db/db';
import type {
  AnnualGoal,
  AnnualGoalArea,
  MoodLevel,
  ReadingCategory,
  ReadingItem,
  ReadingStatus
} from '@/db/types';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { ModalSheet } from '@/components/ui/ModalSheet';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { EmptyState, LoadingSkeleton } from '@/components/ui/StateViews';
import { useUiStore } from '@/stores/useUiStore';
import { createId } from '@/utils/id';
import { formatDateShortIndo, toDateKey } from '@/utils/date';
import { KajianNotesTab } from './KajianNotesTab';

const MOODS: Array<{ id: MoodLevel; label: string }> = [
  { id: 'tenang', label: 'Tenang' },
  { id: 'syukur', label: 'Syukur' },
  { id: 'biasa', label: 'Biasa' },
  { id: 'lelah', label: 'Lelah' },
  { id: 'perlu_jeda', label: 'Perlu jeda' }
];

const READING_CATS: ReadingCategory[] = [
  "Al-Qur'an & Tafsir",
  'Fiqih & Ibadah',
  'Keluarga & Parenting',
  'Keuangan',
  'Umum'
];

const GOAL_AREAS: Array<{ id: AnnualGoalArea; label: string }> = [
  { id: 'ibadah', label: 'Ibadah' },
  { id: 'keluarga', label: 'Keluarga' },
  { id: 'keuangan', label: 'Keuangan' },
  { id: 'ilmu', label: 'Ilmu' },
  { id: 'kesehatan', label: 'Kesehatan' }
];

export function KesejahteraanBacaanPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab =
    rawTab === 'kajian' || rawTab === 'bacaan' || rawTab === 'tahunan'
      ? rawTab
      : 'kesejahteraan';

  const pushToast = useUiStore((s) => s.pushToast);
  const todayKey = toDateKey();
  const currentYear = new Date().getFullYear();

  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);

  // Wellness + Muhasabah local inputs
  const [sleepDraft, setSleepDraft] = useState('');
  const [gratitudeDraft, setGratitudeDraft] = useState('');
  const [fatigueDraft, setFatigueDraft] = useState('');
  const [prayerDraft, setPrayerDraft] = useState('');

  // Book form
  const [bTitle, setBTitle] = useState('');
  const [bAuthor, setBAuthor] = useState('');
  const [bCat, setBCat] = useState<ReadingCategory>('Fiqih & Ibadah');
  const [bPages, setBPages] = useState('');
  const [bError, setBError] = useState<string | null>(null);

  // Annual goal form
  const [gTitle, setGTitle] = useState('');
  const [gArea, setGArea] = useState<AnnualGoalArea>('ibadah');
  const [gError, setGError] = useState<string | null>(null);

  const wellnessLogs = useLiveQuery(() =>
    db.wellnessLogs.filter((w) => w.deletedAt === null).reverse().sortBy('dateKey')
  );
  const readingItems = useLiveQuery(() =>
    db.readingItems.filter((r) => r.deletedAt === null).toArray()
  );
  const annualGoals = useLiveQuery(() =>
    db.annualGoals.filter((g) => g.deletedAt === null && g.year === currentYear).toArray()
  );

  if (wellnessLogs === undefined || readingItems === undefined || annualGoals === undefined) {
    return <LoadingSkeleton label="Memuat catatan kesejahteraan, bacaan, dan target tahunan..." />;
  }

  const todayWellness = wellnessLogs.find((w) => w.dateKey === todayKey);

  const upsertTodayWellness = async (
    patch: Partial<{
      waterGlasses: number;
      sleepHours: number | null;
      mood: MoodLevel | null;
      gratitudeNote: string | null;
      fatigueNote: string | null;
      tomorrowPrayer: string | null;
    }>
  ) => {
    const now = Date.now();
    if (todayWellness) {
      await db.wellnessLogs.update(todayWellness.id, {
        ...patch,
        updatedAt: now,
        syncStatus: 'pending'
      });
    } else {
      await db.wellnessLogs.add({
        id: createId(),
        dateKey: todayKey,
        waterGlasses: patch.waterGlasses ?? 0,
        waterGoal: 8,
        sleepHours: patch.sleepHours ?? null,
        mood: patch.mood ?? null,
        gratitudeNote: patch.gratitudeNote ?? null,
        fatigueNote: patch.fatigueNote ?? null,
        tomorrowPrayer: patch.tomorrowPrayer ?? null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });
    }
  };

  const handleSaveWellnessNotes = async (e: FormEvent) => {
    e.preventDefault();
    const parsedSleep = sleepDraft.trim() ? Number(sleepDraft) : todayWellness?.sleepHours ?? null;
    await upsertTodayWellness({
      sleepHours: parsedSleep && Number.isFinite(parsedSleep) ? parsedSleep : null,
      gratitudeNote: gratitudeDraft.trim() || todayWellness?.gratitudeNote || null,
      fatigueNote: fatigueDraft.trim() || todayWellness?.fatigueNote || null,
      tomorrowPrayer: prayerDraft.trim() || todayWellness?.tomorrowPrayer || null
    });
    pushToast('Muhasabah dan catatan kesejahteraan hari ini disimpan.', 'success');
  };

  const handleAddBook = async (e: FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim()) {
      setBError('Tuliskan judul buku atau kitab.');
      return;
    }
    const total = bPages.trim() ? Number.parseInt(bPages, 10) : null;
    const now = Date.now();
    await db.readingItems.add({
      id: createId(),
      title: bTitle.trim(),
      author: bAuthor.trim() || null,
      category: bCat,
      totalPages: total && total > 0 ? total : null,
      currentPage: 0,
      status: 'reading',
      notes: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setBTitle('');
    setBAuthor('');
    setBPages('');
    setBError(null);
    setBookModalOpen(false);
    pushToast('Buku ditambahkan ke daftar bacaan.', 'success');
  };

  const handleBumpPage = async (book: ReadingItem, delta: number) => {
    const nextPage = Math.max(0, book.currentPage + delta);
    const clamped = book.totalPages ? Math.min(book.totalPages, nextPage) : nextPage;
    const nextStatus: ReadingStatus =
      book.totalPages && clamped >= book.totalPages ? 'finished' : 'reading';
    await db.readingItems.update(book.id, {
      currentPage: clamped,
      status: nextStatus,
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
  };

  const handleAddGoal = async (e: FormEvent) => {
    e.preventDefault();
    if (!gTitle.trim()) {
      setGError('Tuliskan resolusi atau target tahunan Anda.');
      return;
    }
    const now = Date.now();
    await db.annualGoals.add({
      id: createId(),
      year: currentYear,
      area: gArea,
      title: gTitle.trim(),
      progressPercent: 0,
      isCompleted: false,
      notes: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setGTitle('');
    setGError(null);
    setGoalModalOpen(false);
    pushToast('Target tahunan baru disimpan.', 'success');
  };

  const handleSetGoalProgress = async (goal: AnnualGoal, pct: number) => {
    await db.annualGoals.update(goal.id, {
      progressPercent: pct,
      isCompleted: pct >= 100,
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="safa-h1">Jurnal, Kajian &amp; Bacaan</h1>
        <p className="mb-0 mt-1 text-[0.84rem] text-[var(--ink-muted)]">
          Muhasabah malam, catatan kajian yang terhubung ke Rencana, daftar kitab, dan target{' '}
          {currentYear}
        </p>
      </div>

      {/* Tablet-only sub-tabs (Mobile uses BottomNav; Desktop lg+ uses SideNav) */}
      <div
        role="tablist"
        aria-label="Pilih tab jurnal"
        className="hidden gap-2 overflow-x-auto pb-1 sm:flex lg:hidden"
      >
        {(
          [
            { id: 'kesejahteraan', label: 'Muhasabah & Sehat' },
            { id: 'kajian', label: 'Catatan Kajian' },
            { id: 'bacaan', label: 'Daftar Bacaan' },
            { id: 'tahunan', label: `Target ${currentYear}` }
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setSearchParams(tab.id === 'kesejahteraan' ? {} : { tab: tab.id })}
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

      {activeTab === 'kesejahteraan' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
          <PaperCard>
            <h2 className="font-display mb-3 mt-0 text-[1.08rem] font-semibold">
              Kondisi Hari Ini ({formatDateShortIndo(todayKey)})
            </h2>

            {/* Water counter */}
            <div className="mb-4 flex items-center justify-between gap-3 rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
              <div>
                <span className="block text-sm font-semibold">Minum Air Putih</span>
                <span className="tabular text-xs text-[var(--ink-muted)]">
                  {todayWellness?.waterGlasses ?? 0} dari {todayWellness?.waterGoal ?? 8} gelas
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Kurangi gelas air"
                  disabled={(todayWellness?.waterGlasses ?? 0) <= 0}
                  onClick={() =>
                    void upsertTodayWellness({
                      waterGlasses: Math.max(0, (todayWellness?.waterGlasses ?? 0) - 1)
                    })
                  }
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--border-control)] bg-[var(--bg-surface)]"
                >
                  <Minus size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Tambah gelas air"
                  onClick={() =>
                    void upsertTodayWellness({
                      waterGlasses: (todayWellness?.waterGlasses ?? 0) + 1
                    })
                  }
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                >
                  <Plus size={16} aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Mood selector */}
            <div className="mb-4">
              <span className="mb-1.5 block text-sm font-semibold">Suasana hati hari ini</span>
              <div role="group" aria-label="Pilih suasana hati" className="flex flex-wrap gap-2">
                {MOODS.map((m) => {
                  const selected = todayWellness?.mood === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => void upsertTodayWellness({ mood: m.id })}
                      className={[
                        'min-h-[44px] rounded-[var(--r-input)] border px-3 py-1.5 text-sm font-semibold',
                        selected
                          ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage)]'
                          : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                      ].join(' ')}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSaveWellnessNotes}>
              <FormField id="sleep-hours" label="Durasi tidur semalam (jam)">
                <input
                  id="sleep-hours"
                  type="number"
                  step="0.5"
                  min="0"
                  max="24"
                  className={INPUT_CLASS}
                  value={sleepDraft || (todayWellness?.sleepHours ? String(todayWellness.sleepHours) : '')}
                  onChange={(e) => setSleepDraft(e.target.value)}
                  placeholder="Contoh: 7"
                />
              </FormField>

              <FormField id="gratitude-note" label="1. Satu hal yang disyukuri hari ini">
                <input
                  id="gratitude-note"
                  type="text"
                  className={INPUT_CLASS}
                  value={gratitudeDraft || todayWellness?.gratitudeNote || ''}
                  onChange={(e) => setGratitudeDraft(e.target.value)}
                  placeholder="Alhamdulillah hari ini..."
                />
              </FormField>

              <FormField id="fatigue-note" label="2. Apa yang membuat lelah hari ini? (Muhasabah)">
                <input
                  id="fatigue-note"
                  type="text"
                  className={INPUT_CLASS}
                  value={fatigueDraft || todayWellness?.fatigueNote || ''}
                  onChange={(e) => setFatigueDraft(e.target.value)}
                  placeholder="Tuliskan dengan jujur agar hati lebih lapang..."
                />
              </FormField>

              <FormField id="tomorrow-prayer" label="3. Satu doa atau harapan untuk esok">
                <input
                  id="tomorrow-prayer"
                  type="text"
                  className={INPUT_CLASS}
                  value={prayerDraft || todayWellness?.tomorrowPrayer || ''}
                  onChange={(e) => setPrayerDraft(e.target.value)}
                  placeholder="Ya Allah, mudahkanlah esok untuk..."
                />
              </FormField>

              <Button type="submit" fullWidth>
                Simpan Muhasabah Hari Ini
              </Button>
            </form>
          </PaperCard>

          <PaperCard>
            <h2 className="font-display mb-3 mt-0 text-[1.08rem] font-semibold">
              Riwayat 7 Hari Terakhir
            </h2>
            {wellnessLogs.length === 0 ? (
              <p className="m-0 text-sm text-[var(--ink-muted)]">
                Belum ada catatan kesejahteraan. Mulai dengan mencatat minum air atau suasana hati
                hari ini.
              </p>
            ) : (
              <ul className="ruled-list">
                {wellnessLogs.slice(0, 7).map((log) => (
                  <li key={log.id} className="ruled-item py-2.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <strong>{formatDateShortIndo(log.dateKey)}</strong>
                      <span className="tabular text-xs text-[var(--ink-muted)]">
                        Air {log.waterGlasses} gls
                        {log.sleepHours ? ` \u00B7 Tidur ${log.sleepHours} jam` : ''}
                        {log.mood ? ` \u00B7 ${MOODS.find((m) => m.id === log.mood)?.label ?? log.mood}` : ''}
                      </span>
                    </div>
                    {log.gratitudeNote && (
                      <p className="mb-0 mt-1 text-xs text-[var(--ink-muted)]">
                        Syukur: {log.gratitudeNote}
                      </p>
                    )}
                    {log.tomorrowPrayer && (
                      <p className="mb-0 mt-0.5 text-xs text-[var(--sage)]">
                        Doa esok: {log.tomorrowPrayer}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </PaperCard>
        </div>
      )}

      {activeTab === 'kajian' && <KajianNotesTab />}

      {activeTab === 'bacaan' && (
        <PaperCard>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display m-0 text-[1.08rem] font-semibold">
              Daftar Buku &amp; Kitab
            </h2>
            <Button variant="primary" onClick={() => setBookModalOpen(true)}>
              <Plus size={16} aria-hidden="true" />
              <span>Tambah Buku</span>
            </Button>
          </div>

          {readingItems.length === 0 ? (
            <EmptyState
              title="Daftar bacaan masih kosong"
              description="Catat buku tafsir, fiqih, pengasuhan, atau keuangan yang sedang Anda baca beserta halaman terakhirnya."
              actionLabel="Tambah Buku Pertama"
              onAction={() => setBookModalOpen(true)}
            />
          ) : (
            <ul className="ruled-list">
              {readingItems.map((book) => {
                const pct =
                  book.totalPages && book.totalPages > 0
                    ? Math.min(100, Math.round((book.currentPage / book.totalPages) * 100))
                    : null;
                return (
                  <li key={book.id} className="ruled-item py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{book.title}</span>
                          <StatusTag tone={book.status === 'finished' ? 'safe' : 'soon'} showIcon={false}>
                            {book.status === 'finished' ? 'Selesai' : 'Dibaca'}
                          </StatusTag>
                        </div>
                        <span className="tabular mt-0.5 block text-xs text-[var(--ink-muted)]">
                          {book.category}
                          {book.author ? ` \u00B7 ${book.author}` : ''} &middot; Hal.{' '}
                          {book.currentPage}
                          {book.totalPages ? `/${book.totalPages} (${pct}%)` : ''}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button variant="secondary" onClick={() => void handleBumpPage(book, 5)}>
                          +5 hal
                        </Button>
                        <button
                          type="button"
                          onClick={() =>
                            void db.readingItems.update(book.id, {
                              deletedAt: Date.now(),
                              updatedAt: Date.now()
                            })
                          }
                          aria-label={`Hapus buku ${book.title}`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                        >
                          <Trash size={17} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </PaperCard>
      )}

      {activeTab === 'tahunan' && (
        <PaperCard>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display m-0 text-[1.08rem] font-semibold">
              Target Tahun {currentYear}
            </h2>
            <Button variant="primary" onClick={() => setGoalModalOpen(true)}>
              <Plus size={16} aria-hidden="true" />
              <span>Tambah Target</span>
            </Button>
          </div>

          {annualGoals.length === 0 ? (
            <EmptyState
              title={`Belum ada target tahun ${currentYear}`}
              description="Tuliskan target besar untuk ibadah, keluarga, ilmu, kesehatan, dan keuangan tahun ini."
              actionLabel="Tambah Target Tahunan"
              onAction={() => setGoalModalOpen(true)}
            />
          ) : (
            <ul className="ruled-list">
              {annualGoals.map((goal) => (
                <li key={goal.id} className="ruled-item py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{goal.title}</span>
                        <StatusTag tone={goal.isCompleted ? 'safe' : 'soon'} showIcon={false}>
                          {GOAL_AREAS.find((a) => a.id === goal.area)?.label ?? goal.area}
                        </StatusTag>
                      </div>
                      <span className="tabular text-xs text-[var(--ink-muted)]">
                        Progres: {goal.progressPercent}%
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        void db.annualGoals.update(goal.id, {
                          deletedAt: Date.now(),
                          updatedAt: Date.now()
                        })
                      }
                      aria-label={`Hapus target ${goal.title}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                    >
                      <Trash size={17} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={`Atur progres ${goal.title}`}>
                    {[0, 25, 50, 75, 100].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        aria-pressed={goal.progressPercent === pct}
                        onClick={() => void handleSetGoalProgress(goal, pct)}
                        className={[
                          'min-h-[36px] rounded-[var(--r-tag)] border px-2.5 py-1 text-xs font-semibold tabular',
                          goal.progressPercent === pct
                            ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-muted)]'
                        ].join(' ')}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </PaperCard>
      )}

      {/* Add Book Modal */}
      <ModalSheet open={bookModalOpen} onClose={() => setBookModalOpen(false)} title="Tambah Buku / Kitab">
        <form onSubmit={handleAddBook} noValidate>
          <FormField id="bk-title" label="Judul buku" error={bError}>
            <input
              id="bk-title"
              type="text"
              className={INPUT_CLASS}
              value={bTitle}
              onChange={(e) => setBTitle(e.target.value)}
              placeholder="Contoh: Fiqih Sunnah Wanita"
            />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="bk-author" label="Penulis (opsional)">
              <input
                id="bk-author"
                type="text"
                className={INPUT_CLASS}
                value={bAuthor}
                onChange={(e) => setBAuthor(e.target.value)}
              />
            </FormField>
            <FormField id="bk-pages" label="Total halaman (opsional)">
              <input
                id="bk-pages"
                type="number"
                min="1"
                className={INPUT_CLASS}
                value={bPages}
                onChange={(e) => setBPages(e.target.value)}
                placeholder="320"
              />
            </FormField>
          </div>
          <FormField id="bk-cat" label="Kategori">
            <select
              id="bk-cat"
              className={INPUT_CLASS}
              value={bCat}
              onChange={(e) => setBCat(e.target.value as ReadingCategory)}
            >
              {READING_CATS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </FormField>
          <Button type="submit" fullWidth>
            Simpan ke Daftar Bacaan
          </Button>
        </form>
      </ModalSheet>

      {/* Add Annual Goal Modal */}
      <ModalSheet
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={`Tambah Target Tahun ${currentYear}`}
      >
        <form onSubmit={handleAddGoal} noValidate>
          <FormField id="ag-title" label="Target yang ingin dicapai" error={gError}>
            <input
              id="ag-title"
              type="text"
              className={INPUT_CLASS}
              value={gTitle}
              onChange={(e) => setGTitle(e.target.value)}
              placeholder="Contoh: Khatam Al-Qur'an 2 kali tahun ini"
            />
          </FormField>
          <FormField id="ag-area" label="Bidang kehidupan">
            <select
              id="ag-area"
              className={INPUT_CLASS}
              value={gArea}
              onChange={(e) => setGArea(e.target.value as AnnualGoalArea)}
            >
              {GOAL_AREAS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </FormField>
          <Button type="submit" fullWidth>
            Simpan Target Tahunan
          </Button>
        </form>
      </ModalSheet>
    </div>
  );
}
