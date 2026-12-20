import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle, Plus, Trash } from '@phosphor-icons/react';
import { db } from '@/db/db';
import type { Challenge, HaidCycle, QadhaFastEntry } from '@/db/types';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { ModalSheet } from '@/components/ui/ModalSheet';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { EmptyState, LoadingSkeleton } from '@/components/ui/StateViews';
import { useUiStore } from '@/stores/useUiStore';
import { createId } from '@/utils/id';
import { addDaysToKey, formatDateShortIndo, toDateKey } from '@/utils/date';
import { getChallengeProgress, getQadhaSummary } from './qadhaUtils';

const CHALLENGE_TEMPLATES = [
  {
    title: 'Persiapan Ramadan 30 Hari',
    days: 30,
    habits: ['Tilawah minimal 4 halaman', 'Dzikir pagi & petang', 'Sedekah harian ringan']
  },
  {
    title: '21 Hari Hemat Belanja Dapur',
    days: 21,
    habits: ['Cek stok kulkas sebelum belanja', 'Masak menu rumah hari ini', 'Catat semua pengeluaran dapur']
  },
  {
    title: 'Tantangan Tahajud & Subuh 14 Hari',
    days: 14,
    habits: ['Tidur lebih awal sebelum pukul 22.30', 'Sholat malam / witir', 'Sholat Subuh tepat waktu']
  }
];

export function TantanganQadhaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'qadha' ? 'qadha' : 'tantangan';

  const pushToast = useUiStore((s) => s.pushToast);
  const todayKey = toDateKey();

  const [challengeModalOpen, setChallengeModalOpen] = useState(false);
  const [qadhaModalOpen, setQadhaModalOpen] = useState(false);

  // Custom challenge form
  const [chTitle, setChTitle] = useState('');
  const [chDays, setChDays] = useState('30');
  const [chHabitsRaw, setChHabitsRaw] = useState('');
  const [chError, setChError] = useState<string | null>(null);

  // Qadha form
  const [qYear, setQYear] = useState('1447 H');
  const [qDays, setQDays] = useState('7');
  const [qNote, setQNote] = useState('');
  const [qError, setQError] = useState<string | null>(null);

  const challenges = useLiveQuery(() =>
    db.challenges.filter((c) => c.deletedAt === null && !c.isArchived).toArray()
  );
  const challengeLogs = useLiveQuery(() =>
    db.challengeLogs.filter((l) => l.deletedAt === null).toArray()
  );
  const qadhaEntries = useLiveQuery(() =>
    db.qadhaFasts.filter((q) => q.deletedAt === null).toArray()
  );
  const haidCycles = useLiveQuery(() =>
    db.haidCycles.filter((h) => h.deletedAt === null).toArray()
  );

  if (
    challenges === undefined ||
    challengeLogs === undefined ||
    qadhaEntries === undefined ||
    haidCycles === undefined
  ) {
    return <LoadingSkeleton label="Memuat tantangan dan catatan Qadha puasa..." />;
  }

  const qadhaSummary = getQadhaSummary(qadhaEntries, haidCycles);

  const handleStartTemplate = async (tpl: (typeof CHALLENGE_TEMPLATES)[number]) => {
    const now = Date.now();
    await db.challenges.add({
      id: createId(),
      title: tpl.title,
      startDate: todayKey,
      endDate: addDaysToKey(todayKey, tpl.days - 1),
      habitItems: tpl.habits.map((h) => ({ id: createId(), title: h })),
      notes: null,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    pushToast(`Tantangan "${tpl.title}" dimulai hari ini.`, 'success');
  };

  const handleCreateChallenge = async (e: FormEvent) => {
    e.preventDefault();
    const daysNum = Math.min(90, Math.max(3, Number.parseInt(chDays, 10) || 30));
    const lines = chHabitsRaw
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (!chTitle.trim() || lines.length === 0) {
      setChError('Tuliskan judul tantangan dan minimal 1 target kebiasaan harian.');
      return;
    }

    const now = Date.now();
    await db.challenges.add({
      id: createId(),
      title: chTitle.trim(),
      startDate: todayKey,
      endDate: addDaysToKey(todayKey, daysNum - 1),
      habitItems: lines.map((line) => ({ id: createId(), title: line })),
      notes: null,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setChTitle('');
    setChHabitsRaw('');
    setChError(null);
    setChallengeModalOpen(false);
    pushToast('Tantangan baru berhasil dibuat.', 'success');
  };

  const handleToggleChallengeHabit = async (challenge: Challenge, habitItemId: string) => {
    const existing = challengeLogs.find(
      (l) =>
        l.challengeId === challenge.id &&
        l.habitItemId === habitItemId &&
        l.dateKey === todayKey
    );
    const now = Date.now();
    if (existing) {
      await db.challengeLogs.update(existing.id, {
        completed: !existing.completed,
        updatedAt: now,
        syncStatus: 'pending'
      });
    } else {
      await db.challengeLogs.add({
        id: createId(),
        challengeId: challenge.id,
        habitItemId,
        dateKey: todayKey,
        completed: true,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });
    }
  };

  const handleAddQadha = async (e: FormEvent) => {
    e.preventDefault();
    const total = Number.parseInt(qDays, 10);
    if (!qYear.trim() || !total || total <= 0) {
      setQError('Tuliskan tahun Hijriah dan jumlah hari tanggungan lebih dari 0.');
      return;
    }
    const now = Date.now();
    await db.qadhaFasts.add({
      id: createId(),
      yearHijri: qYear.trim(),
      totalDaysOwed: total,
      completedDates: [],
      sourceCycleId: null,
      notes: qNote.trim() || null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setQNote('');
    setQError(null);
    setQadhaModalOpen(false);
    pushToast(`Catatan Qadha puasa (${total} hari) disimpan.`, 'success');
  };

  const handleImportRamadanCycle = async (cycle: HaidCycle) => {
    const now = Date.now();
    await db.qadhaFasts.add({
      id: createId(),
      yearHijri: `Ramadan (${cycle.startDate.slice(0, 4)})`,
      totalDaysOwed: cycle.qadhaDaysRecorded,
      completedDates: [],
      sourceCycleId: cycle.id,
      notes: `Diimpor dari Mode Haid (${formatDateShortIndo(cycle.startDate)})`,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    pushToast(`${cycle.qadhaDaysRecorded} hari Qadha berhasil ditarik dari Mode Haid.`, 'success');
  };

  const handleLogQadhaDayToday = async (entry: QadhaFastEntry) => {
    if (entry.completedDates.length >= entry.totalDaysOwed) return;
    if (entry.completedDates.includes(todayKey)) {
      pushToast('Puasa ganti hari ini sudah tercatat.');
      return;
    }
    await db.qadhaFasts.update(entry.id, {
      completedDates: [...entry.completedDates, todayKey],
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
    pushToast('Alhamdulillah, 1 hari Qadha puasa hari ini tercatat selesai.', 'success');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="safa-h1">Tantangan &amp; Qadha Puasa</h1>
          <p className="mb-0 mt-1 text-[0.84rem] text-[var(--ink-muted)]">
            Bangun kebiasaan berjangka dan pantau pelunasan puasa ganti dengan tenang
          </p>
        </div>
      </div>

      {/* Tablet-only sub-tabs (Mobile uses BottomNav; Desktop lg+ uses SideNav) */}
      <div
        role="tablist"
        aria-label="Pilih tab Tantangan atau Qadha"
        className="hidden gap-2 sm:flex lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tantangan'}
          onClick={() => setSearchParams({})}
          className={[
            'min-h-[44px] rounded-[var(--r-input)] border px-4 py-2 text-sm font-semibold',
            activeTab === 'tantangan'
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
          ].join(' ')}
        >
          Tantangan Berjangka
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'qadha'}
          onClick={() => setSearchParams({ tab: 'qadha' })}
          className={[
            'min-h-[44px] rounded-[var(--r-input)] border px-4 py-2 text-sm font-semibold',
            activeTab === 'qadha'
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
          ].join(' ')}
        >
          Catatan Qadha Puasa ({qadhaSummary.remaining})
        </button>
      </div>

      {activeTab === 'tantangan' ? (
        <div className="space-y-4">
          <PaperCard>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display m-0 text-[1.08rem] font-semibold">
                  Template Siap Pakai
                </h2>
                <span className="text-xs text-[var(--ink-muted)]">
                  Mulai satu tantangan hari ini atau buat tantangan sendiri
                </span>
              </div>
              <Button variant="primary" onClick={() => setChallengeModalOpen(true)}>
                <Plus size={16} aria-hidden="true" />
                <span>Buat Tantangan</span>
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {CHALLENGE_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.title}
                  className="flex flex-col justify-between rounded-[var(--r-btn)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5"
                >
                  <div>
                    <span className="block font-semibold">{tpl.title}</span>
                    <span className="mt-1 block text-xs text-[var(--ink-muted)]">
                      {tpl.days} hari &middot; {tpl.habits.length} amalan harian
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    className="mt-3"
                    onClick={() => void handleStartTemplate(tpl)}
                  >
                    Mulai Hari Ini
                  </Button>
                </div>
              ))}
            </div>
          </PaperCard>

          {challenges.length === 0 ? (
            <EmptyState
              title="Belum ada tantangan yang sedang berjalan"
              description="Pilih salah satu template di atas atau susun tantangan 14 sampai 30 hari sesuai kebutuhan Anda."
              actionLabel="Buat Tantangan Sendiri"
              onAction={() => setChallengeModalOpen(true)}
            />
          ) : (
            challenges.map((ch) => {
              const prog = getChallengeProgress(ch, challengeLogs, todayKey);
              return (
                <PaperCard key={ch.id}>
                  <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display m-0 text-[1.08rem] font-semibold">{ch.title}</h2>
                      <span className="tabular text-xs text-[var(--ink-muted)]">
                        {formatDateShortIndo(ch.startDate)} s.d. {formatDateShortIndo(ch.endDate)}{' '}
                        &middot; Hari ke-{prog.currentDay} dari {prog.totalDays}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusTag tone="safe">{prog.percent}%</StatusTag>
                      <button
                        type="button"
                        onClick={() =>
                          void db.challenges.update(ch.id, {
                            deletedAt: Date.now(),
                            updatedAt: Date.now()
                          })
                        }
                        aria-label={`Hapus tantangan ${ch.title}`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                      >
                        <Trash size={17} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div
                    className="mb-3 h-2 w-full overflow-hidden rounded bg-[var(--bg-subtle)]"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded bg-[var(--sage)]"
                      style={{ width: `${prog.percent}%` }}
                    />
                  </div>

                  <ul className="ruled-list">
                    {ch.habitItems.map((habit) => {
                      const checked = challengeLogs.some(
                        (l) =>
                          l.challengeId === ch.id &&
                          l.habitItemId === habit.id &&
                          l.dateKey === todayKey &&
                          l.completed
                      );
                      return (
                        <li key={habit.id} className="ruled-item py-2">
                          <label
                            htmlFor={`ch-${ch.id}-${habit.id}`}
                            className="flex min-h-[44px] items-center gap-3"
                          >
                            <input
                              id={`ch-${ch.id}-${habit.id}`}
                              type="checkbox"
                              checked={checked}
                              onChange={() => void handleToggleChallengeHabit(ch, habit.id)}
                              className="h-[22px] w-[22px] shrink-0 accent-[var(--sage)]"
                            />
                            <span
                              className={checked ? 'text-[var(--ink-muted)] line-through' : 'font-medium'}
                            >
                              {habit.title}
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </PaperCard>
              );
            })
          )}
        </div>
      ) : (
        /* Qadha Puasa Tab */
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2.5">
            <PaperCard className="p-3.5 text-center">
              <span className="block text-xs text-[var(--ink-muted)]">Tanggungan</span>
              <strong className="font-display tabular text-2xl">{qadhaSummary.totalOwed}</strong>
            </PaperCard>
            <PaperCard className="p-3.5 text-center">
              <span className="block text-xs text-[var(--ink-muted)]">Selesai</span>
              <strong className="font-display tabular text-2xl text-[var(--sage)]">
                {qadhaSummary.totalCompleted}
              </strong>
            </PaperCard>
            <PaperCard className="p-3.5 text-center">
              <span className="block text-xs text-[var(--ink-muted)]">Sisa Hari</span>
              <strong className="font-display tabular text-2xl text-[var(--accent)]">
                {qadhaSummary.remaining}
              </strong>
            </PaperCard>
          </div>

          {qadhaSummary.unimportedRamadanCycles.length > 0 && (
            <PaperCard className="border-[var(--sage)] bg-[var(--sage-soft)]">
              <h2 className="font-display mb-1 mt-0 text-base font-semibold text-[var(--sage)]">
                Ditemukan riwayat Mode Haid Ramadan
              </h2>
              <p className="mb-3 mt-0 text-sm">
                Anda bisa menarik jumlah hari berikut langsung ke daftar Qadha puasa:
              </p>
              <div className="flex flex-wrap gap-2">
                {qadhaSummary.unimportedRamadanCycles.map((cycle) => (
                  <Button
                    key={cycle.id}
                    variant="secondary"
                    onClick={() => void handleImportRamadanCycle(cycle)}
                  >
                    Impor {cycle.qadhaDaysRecorded} hari ({formatDateShortIndo(cycle.startDate)})
                  </Button>
                ))}
              </div>
            </PaperCard>
          )}

          <PaperCard>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display m-0 text-[1.08rem] font-semibold">Daftar Qadha Puasa</h2>
              <Button variant="primary" onClick={() => setQadhaModalOpen(true)}>
                <Plus size={16} aria-hidden="true" />
                <span>Tambah Catatan Qadha</span>
              </Button>
            </div>

            {qadhaEntries.length === 0 ? (
              <EmptyState
                title="Tidak ada tanggungan Qadha puasa tercatat"
                description="Catat jumlah hari puasa Ramadan yang perlu diganti agar mudah dicicil sepanjang tahun."
                actionLabel="Catat Tanggungan Qadha"
                onAction={() => setQadhaModalOpen(true)}
              />
            ) : (
              <ul className="ruled-list">
                {qadhaEntries.map((entry) => {
                  const done = entry.completedDates.length;
                  const rem = Math.max(0, entry.totalDaysOwed - done);
                  const isFinished = rem === 0;
                  return (
                    <li
                      key={entry.id}
                      className="ruled-item flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">Ramadan {entry.yearHijri}</span>
                          <StatusTag tone={isFinished ? 'safe' : 'warn'}>
                            {isFinished ? 'Lunas' : `Sisa ${rem} hari`}
                          </StatusTag>
                        </div>
                        <span className="tabular mt-0.5 block text-xs text-[var(--ink-muted)]">
                          Selesai {done} dari {entry.totalDaysOwed} hari
                          {entry.notes ? ` \u00B7 ${entry.notes}` : ''}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {!isFinished && (
                          <Button
                            variant="secondary"
                            onClick={() => void handleLogQadhaDayToday(entry)}
                          >
                            <CheckCircle size={17} aria-hidden="true" />
                            <span>Catat 1 Hari Hari Ini</span>
                          </Button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            void db.qadhaFasts.update(entry.id, {
                              deletedAt: Date.now(),
                              updatedAt: Date.now()
                            })
                          }
                          aria-label={`Hapus catatan Qadha ${entry.yearHijri}`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                        >
                          <Trash size={17} aria-hidden="true" />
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

      {/* Custom Challenge Modal */}
      <ModalSheet
        open={challengeModalOpen}
        onClose={() => setChallengeModalOpen(false)}
        title="Buat Tantangan Berjangka"
      >
        <form onSubmit={handleCreateChallenge} noValidate>
          <FormField id="ch-title" label="Judul tantangan" error={chError}>
            <input
              id="ch-title"
              type="text"
              className={INPUT_CLASS}
              value={chTitle}
              onChange={(e) => setChTitle(e.target.value)}
              placeholder="Contoh: 30 Hari Baca Al-Mulk Sebelum Tidur"
            />
          </FormField>
          <FormField id="ch-days" label="Durasi (hari)">
            <input
              id="ch-days"
              type="number"
              min="3"
              max="90"
              className={INPUT_CLASS}
              value={chDays}
              onChange={(e) => setChDays(e.target.value)}
            />
          </FormField>
          <FormField
            id="ch-habits"
            label="Daftar amalan / kebiasaan (1 item per baris)"
          >
            <textarea
              id="ch-habits"
              rows={4}
              className={INPUT_CLASS}
              value={chHabitsRaw}
              onChange={(e) => setChHabitsRaw(e.target.value)}
              placeholder={'Baca Surat Al-Mulk\nDzikir sebelum tidur\nWudhu sebelum tidur'}
            />
          </FormField>
          <Button type="submit" fullWidth>
            Mulai Tantangan
          </Button>
        </form>
      </ModalSheet>

      {/* Add Qadha Modal */}
      <ModalSheet
        open={qadhaModalOpen}
        onClose={() => setQadhaModalOpen(false)}
        title="Tambah Catatan Qadha Puasa"
      >
        <form onSubmit={handleAddQadha} noValidate>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="q-year" label="Tahun Hijriah" error={qError}>
              <input
                id="q-year"
                type="text"
                className={INPUT_CLASS}
                value={qYear}
                onChange={(e) => setQYear(e.target.value)}
                placeholder="1447 H"
              />
            </FormField>
            <FormField id="q-days" label="Jumlah hari tanggungan">
              <input
                id="q-days"
                type="number"
                min="1"
                max="30"
                className={INPUT_CLASS}
                value={qDays}
                onChange={(e) => setQDays(e.target.value)}
              />
            </FormField>
          </div>
          <FormField id="q-note" label="Catatan (opsional)">
            <input
              id="q-note"
              type="text"
              className={INPUT_CLASS}
              value={qNote}
              onChange={(e) => setQNote(e.target.value)}
              placeholder="Contoh: Udzur haid 7 hari"
            />
          </FormField>
          <Button type="submit" fullWidth>
            Simpan Tanggungan Qadha
          </Button>
        </form>
      </ModalSheet>
    </div>
  );
}
