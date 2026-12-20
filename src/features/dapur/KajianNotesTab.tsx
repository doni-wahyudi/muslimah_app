import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckSquare, Plus, Repeat, Trash } from '@phosphor-icons/react';
import { db } from '@/db/db';
import type { KajianActionPoint, KajianNote } from '@/db/types';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { ModalSheet } from '@/components/ui/ModalSheet';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { EmptyState, LoadingSkeleton } from '@/components/ui/StateViews';
import { EditorialIllustration } from '@/components/ui/EditorialIllustration';
import { assetUrl } from '@/utils/asset';
import { useUiStore } from '@/stores/useUiStore';
import { createId } from '@/utils/id';
import { formatDateShortIndo, toDateKey } from '@/utils/date';

const TOPICS = ['Tafsir', 'Fiqih Wanita', 'Keluarga & Parenting', 'Muamalah', 'Tazkiyatun Nafs', 'Umum'];

export function KajianNotesTab() {
  const pushToast = useUiStore((s) => s.pushToast);
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState('');

  // Form state
  const [title, setTitle] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [topic, setTopic] = useState('Fiqih Wanita');
  const [summary, setSummary] = useState('');
  const [actionsRaw, setActionsRaw] = useState('');
  const [error, setError] = useState<string | null>(null);

  const notes = useLiveQuery(() =>
    db.kajianNotes.filter((n) => n.deletedAt === null).reverse().sortBy('dateKey')
  );

  if (notes === undefined) {
    return <LoadingSkeleton label="Memuat buku catatan kajian..." />;
  }

  const q = search.trim().toLowerCase();
  const filtered = notes.filter((n) => {
    if (!q) return true;
    return (
      n.title.toLowerCase().includes(q) ||
      n.speaker.toLowerCase().includes(q) ||
      n.topic.toLowerCase().includes(q) ||
      n.summary.toLowerCase().includes(q)
    );
  });

  const handleSaveNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) {
      setError('Tuliskan judul kajian dan ringkasan materinya.');
      return;
    }
    const points: KajianActionPoint[] = actionsRaw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((text) => ({ id: createId(), text, convertedTo: null }));

    const now = Date.now();
    await db.kajianNotes.add({
      id: createId(),
      title: title.trim(),
      speaker: speaker.trim() || 'Pemateri Kajian',
      dateKey: toDateKey(),
      topic,
      summary: summary.trim(),
      actionPoints: points,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setTitle('');
    setSpeaker('');
    setSummary('');
    setActionsRaw('');
    setError(null);
    setModalOpen(false);
    pushToast('Catatan kajian berhasil disimpan.', 'success');
  };

  const handleConvertAction = async (
    note: KajianNote,
    point: KajianActionPoint,
    target: 'task' | 'routine'
  ) => {
    const now = Date.now();
    if (target === 'task') {
      await db.tasks.add({
        id: createId(),
        title: point.text,
        dateKey: toDateKey(),
        zone: 'subuh_pagi',
        isPriority: true,
        completed: false,
        notes: `Dari kajian: ${note.title}`,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });
    } else {
      const count = await db.dailyRoutines.count();
      await db.dailyRoutines.add({
        id: createId(),
        title: point.text,
        altTitle: null,
        zone: 'subuh_pagi',
        isPrayerOrFast: false,
        targetCount: null,
        targetUnit: null,
        orderIndex: count,
        isActive: true,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });
    }

    const updatedPoints = note.actionPoints.map((p) =>
      p.id === point.id ? { ...p, convertedTo: target } : p
    );
    await db.kajianNotes.update(note.id, {
      actionPoints: updatedPoints,
      updatedAt: now,
      syncStatus: 'pending'
    });

    pushToast(
      target === 'task'
        ? 'Poin aksi dikirim ke Prioritas Hari Ini di modul Rencana.'
        : 'Poin aksi ditambahkan ke Rutinitas Harian di modul Rencana.',
      'success'
    );
  };

  return (
    <div className="safa-page-enter space-y-4">
      <PaperCard>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display m-0 text-[1.08rem] font-semibold">
              Buku Catatan Kajian &amp; Tadabbur
            </h2>
            <span className="text-xs text-[var(--ink-muted)]">
              Ubah poin nasihat langsung menjadi tugas atau rutinitas di modul Rencana
            </span>
          </div>
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} aria-hidden="true" />
            <span>Catat Kajian</span>
          </Button>
        </div>

        {notes.length > 0 && (
          <FormField id="kajian-search" label="Cari judul, pemateri, atau tema kajian">
            <input
              id="kajian-search"
              type="search"
              className={INPUT_CLASS}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Contoh: fiqih, sabar, parenting"
            />
          </FormField>
        )}

        {filtered.length === 0 ? (
          <EmptyState
            title="Belum ada catatan kajian tersimpan"
            description="Catat ringkasan kajian majelis taklim atau kajian daring beserta poin amalan yang ingin langsung diterapkan."
            actionLabel="Tulis Catatan Kajian Pertama"
            onAction={() => setModalOpen(true)}
            illustration={
              <EditorialIllustration
                src={assetUrl('illustrations/kajian-quran.webp')}
                alt="Ilustrasi Al-Qur'an terbuka di atas rehal kayu, buku catatan kajian, tasbih, dan secangkir teh hangat"
                width={630}
                height={530}
              />
            }
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((note) => (
              <div
                key={note.id}
                className="rounded-[var(--r-btn)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4"
              >
                <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display m-0 text-base font-semibold">{note.title}</h3>
                      <StatusTag tone="safe" showIcon={false}>
                        {note.topic}
                      </StatusTag>
                    </div>
                    <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                      {note.speaker} &middot; {formatDateShortIndo(note.dateKey)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void db.kajianNotes.update(note.id, {
                        deletedAt: Date.now(),
                        updatedAt: Date.now()
                      })
                    }
                    aria-label={`Hapus catatan kajian ${note.title}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                  >
                    <Trash size={16} aria-hidden="true" />
                  </button>
                </div>

                <p className="mb-3 mt-0 whitespace-pre-line text-sm text-[var(--ink-primary)]">
                  {note.summary}
                </p>

                {note.actionPoints.length > 0 && (
                  <div className="border-t border-[var(--border-hairline)] pt-2.5">
                    <span className="mb-1.5 block text-xs font-bold text-[var(--ink-muted)]">
                      Poin Amalan untuk Diterapkan:
                    </span>
                    <ul className="ruled-list">
                      {note.actionPoints.map((pt) => (
                        <li
                          key={pt.id}
                          className="ruled-item flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                        >
                          <span className="min-w-0 flex-1 font-medium">{pt.text}</span>
                          {pt.convertedTo ? (
                            <StatusTag tone="safe" showIcon={false}>
                              {pt.convertedTo === 'task'
                                ? 'Masuk Tugas'
                                : 'Masuk Rutinitas'}
                            </StatusTag>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              <Button
                                variant="secondary"
                                onClick={() => void handleConvertAction(note, pt, 'task')}
                              >
                                <CheckSquare size={15} aria-hidden="true" />
                                <span>Jadikan Tugas</span>
                              </Button>
                              <Button
                                variant="secondary"
                                onClick={() => void handleConvertAction(note, pt, 'routine')}
                              >
                                <Repeat size={15} aria-hidden="true" />
                                <span>Jadikan Rutinitas</span>
                              </Button>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </PaperCard>

      <ModalSheet
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Catat Materi Kajian"
      >
        <form onSubmit={handleSaveNote} noValidate>
          <FormField id="kj-title" label="Judul / tema kajian" error={error}>
            <input
              id="kj-title"
              type="text"
              className={INPUT_CLASS}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Menjaga Ketenangan Hati dalam Mengurus Rumah"
            />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="kj-speaker" label="Ustadz / Ustadzah (opsional)">
              <input
                id="kj-speaker"
                type="text"
                className={INPUT_CLASS}
                value={speaker}
                onChange={(e) => setSpeaker(e.target.value)}
                placeholder="Nama pemateri"
              />
            </FormField>
            <FormField id="kj-topic" label="Bidang ilmu">
              <select
                id="kj-topic"
                className={INPUT_CLASS}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField id="kj-summary" label="Ringkasan materi">
            <textarea
              id="kj-summary"
              rows={3}
              className={INPUT_CLASS}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Tuliskan inti ilmu yang paling mengena hari ini..."
            />
          </FormField>
          <FormField
            id="kj-actions"
            label="Poin amalan yang ingin diterapkan (1 poin per baris)"
            hint="Setiap baris bisa langsung diubah menjadi Tugas atau Rutinitas di Rencana."
          >
            <textarea
              id="kj-actions"
              rows={3}
              className={INPUT_CLASS}
              value={actionsRaw}
              onChange={(e) => setActionsRaw(e.target.value)}
              placeholder={'Membaca dzikir sebelum tidur\nMenelepon ibu pekan ini'}
            />
          </FormField>
          <Button type="submit" fullWidth>
            Simpan Catatan Kajian
          </Button>
        </form>
      </ModalSheet>
    </div>
  );
}
