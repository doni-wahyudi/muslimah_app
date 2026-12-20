import { useEffect, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { z } from 'zod';
import { Plus, Trash } from '@phosphor-icons/react';
import { ModalSheet } from '@/components/ui/ModalSheet';
import { Button } from '@/components/ui/Button';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { useUiStore, type QuickAddTab } from '@/stores/useUiStore';
import { db } from '@/db/db';
import { ROUTINE_ZONES, type RoutineZone, type TransactionType } from '@/db/types';
import { createId } from '@/utils/id';
import { toDateKey } from '@/utils/date';
import { formatRupiah } from '@/utils/currency';

const taskSchema = z.object({
  title: z.string().trim().min(2, 'Tuliskan nama tugas minimal 2 huruf.'),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal tidak valid.'),
  zone: z.enum(['subuh_pagi', 'dzuhur_siang', 'ashar_petang', 'maghrib_malam']),
  isPriority: z.boolean()
});

const routineSchema = z.object({
  title: z.string().trim().min(2, 'Tuliskan nama rutinitas minimal 2 huruf.'),
  zone: z.enum(['subuh_pagi', 'dzuhur_siang', 'ashar_petang', 'maghrib_malam']),
  isPrayerOrFast: z.boolean(),
  altTitle: z.string().trim().optional(),
  targetCount: z.number().int().positive().nullable(),
  targetUnit: z.string().trim().optional()
});

interface SplitLine {
  id: string;
  categoryId: string;
  amount: string;
  note: string;
}

export function QuickAddSheet() {
  const open = useUiStore((s) => s.quickAddOpen);
  const activeTab = useUiStore((s) => s.quickAddTab);
  const presetTxType = useUiStore((s) => s.quickAddTxPresetType);
  const txPrefill = useUiStore((s) => s.quickAddTxPrefill);
  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const closeQuickAdd = useUiStore((s) => s.closeQuickAdd);
  const pushToast = useUiStore((s) => s.pushToast);

  const wallets = useLiveQuery(() =>
    db.wallets.filter((w) => w.deletedAt === null).sortBy('orderIndex')
  );
  const categories = useLiveQuery(() =>
    db.categories.filter((c) => c.deletedAt === null && !c.isArchived).sortBy('orderIndex')
  );

  // Transaction form state
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txDate, setTxDate] = useState(() => toDateKey());
  const [txCategoryId, setTxCategoryId] = useState('');
  const [txWalletId, setTxWalletId] = useState('');
  const [txTagsRaw, setTxTagsRaw] = useState('');
  const [isSplitMode, setIsSplitMode] = useState(false);
  const [splitLines, setSplitLines] = useState<SplitLine[]>([]);
  const [txError, setTxError] = useState<string | null>(null);

  // Task form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDate, setTaskDate] = useState(() => toDateKey());
  const [taskZone, setTaskZone] = useState<RoutineZone>('subuh_pagi');
  const [taskPriority, setTaskPriority] = useState(true);
  const [taskError, setTaskError] = useState<string | null>(null);

  // Routine form state
  const [rtTitle, setRtTitle] = useState('');
  const [rtZone, setRtZone] = useState<RoutineZone>('subuh_pagi');
  const [rtIsPrayer, setRtIsPrayer] = useState(false);
  const [rtAltTitle, setRtAltTitle] = useState('');
  const [rtTargetRaw, setRtTargetRaw] = useState('');
  const [rtUnit, setRtUnit] = useState('');
  const [rtError, setRtError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);

  // Sync preset type and default category/wallet when opened
  useEffect(() => {
    if (!open) return;
    setTxType(presetTxType);
    if (txPrefill?.note) {
      setTxNote(txPrefill.note);
    }
    if (txPrefill?.categoryNameHint && categories) {
      const hint = txPrefill.categoryNameHint.toLowerCase();
      const matched = categories.find((c) => c.name.toLowerCase().includes(hint));
      if (matched) setTxCategoryId(matched.id);
    }
    setTxError(null);
    setTaskError(null);
    setRtError(null);
  }, [open, presetTxType, txPrefill, categories]);

  useEffect(() => {
    if (wallets && wallets.length > 0 && !txWalletId) {
      setTxWalletId(wallets[0].id);
    }
  }, [wallets, txWalletId]);

  useEffect(() => {
    if (!categories || categories.length === 0) return;
    if (txType === 'sedekah') {
      const sedekahCat = categories.find((c) => c.name.toLowerCase().includes('sedekah'));
      if (sedekahCat) {
        setTxCategoryId(sedekahCat.id);
        return;
      }
    }
    const eligible = categories.filter((c) =>
      txType === 'income' ? c.type === 'income' : c.type === 'expense'
    );
    if (eligible.length > 0 && !eligible.some((c) => c.id === txCategoryId)) {
      setTxCategoryId(eligible[0].id);
    }
  }, [categories, txType, txCategoryId]);

  const switchTab = (tab: QuickAddTab) => {
    setTxError(null);
    setTaskError(null);
    setRtError(null);
    openQuickAdd(tab, txType);
  };

  const eligibleCategories = (categories ?? []).filter((c) =>
    txType === 'income' ? c.type === 'income' : c.type === 'expense'
  );

  const enableSplitMode = () => {
    const firstCat = eligibleCategories[0]?.id ?? '';
    const secondCat = eligibleCategories[1]?.id ?? firstCat;
    setSplitLines([
      { id: createId(), categoryId: firstCat, amount: '', note: '' },
      { id: createId(), categoryId: secondCat, amount: '', note: '' }
    ]);
    setIsSplitMode(true);
  };

  const handleTxSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const chosenWallet = txWalletId || wallets?.[0]?.id || '';
    const tags = txTagsRaw
      .split(',')
      .map((s) => s.trim().replace(/^#/, ''))
      .filter(Boolean);

    if (isSplitMode) {
      const validLines = splitLines.filter(
        (l) => l.categoryId && Number(l.amount) > 0
      );
      if (validLines.length < 2) {
        setTxError('Mode split membutuhkan minimal 2 baris kategori dengan nominal lebih dari Rp 0.');
        return;
      }
      setSaving(true);
      try {
        const now = Date.now();
        const splitGroupId = createId();
        let totalSaved = 0;
        await db.transaction('rw', db.transactions, async () => {
          for (const line of validLines) {
            const amt = Math.round(Number(line.amount));
            totalSaved += amt;
            await db.transactions.add({
              id: createId(),
              type: txType,
              amount: amt,
              categoryId: line.categoryId,
              walletId: chosenWallet,
              dateKey: txDate,
              note: line.note.trim() || txNote.trim() || 'Transaksi split',
              tags: [...tags, 'split'],
              splitGroupId,
              recurringRuleId: null,
              debtId: null,
              createdAt: now,
              updatedAt: now,
              deletedAt: null,
              syncStatus: 'local'
            });
          }
        });
        setTxNote('');
        setTxTagsRaw('');
        setIsSplitMode(false);
        setSplitLines([]);
        setTxError(null);
        closeQuickAdd();
        pushToast(`Transaksi split (${formatRupiah(totalSaved)}) berhasil dicatat.`, 'success');
      } catch {
        setTxError('Gagal menyimpan transaksi split ke perangkat.');
      } finally {
        setSaving(false);
      }
      return;
    }

    const amt = Math.round(Number(txAmount));
    if (!amt || amt <= 0) {
      setTxError('Nominal transaksi harus lebih dari Rp 0.');
      return;
    }
    if (!txNote.trim()) {
      setTxError('Tuliskan catatan singkat transaksi.');
      return;
    }

    setSaving(true);
    try {
      const now = Date.now();
      await db.transactions.add({
        id: createId(),
        type: txType,
        amount: amt,
        categoryId: txCategoryId || eligibleCategories[0]?.id || '',
        walletId: chosenWallet,
        dateKey: txDate,
        note: txNote.trim(),
        tags,
        splitGroupId: null,
        recurringRuleId: null,
        debtId: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });
      setTxAmount('');
      setTxNote('');
      setTxTagsRaw('');
      setTxError(null);
      closeQuickAdd();
      pushToast(`Transaksi ${formatRupiah(amt)} berhasil dicatat.`, 'success');
    } catch {
      setTxError('Gagal menyimpan transaksi ke perangkat.');
    } finally {
      setSaving(false);
    }
  };

  const handleTaskSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = taskSchema.safeParse({
      title: taskTitle,
      dateKey: taskDate,
      zone: taskZone,
      isPriority: taskPriority
    });

    if (!parsed.success) {
      setTaskError(parsed.error.issues[0]?.message ?? 'Mohon lengkapi data tugas.');
      return;
    }

    setSaving(true);
    try {
      const now = Date.now();
      await db.tasks.add({
        id: createId(),
        title: parsed.data.title,
        dateKey: parsed.data.dateKey,
        zone: parsed.data.zone,
        isPriority: parsed.data.isPriority,
        completed: false,
        notes: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });
      setTaskTitle('');
      setTaskError(null);
      closeQuickAdd();
      pushToast('Rencana tugas berhasil disimpan.', 'success');
    } catch {
      setTaskError('Gagal menyimpan tugas ke penyimpanan perangkat.');
    } finally {
      setSaving(false);
    }
  };

  const handleRoutineSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const targetNum = rtTargetRaw.trim() ? Number.parseInt(rtTargetRaw, 10) : null;
    if (rtTargetRaw.trim() && (!Number.isFinite(targetNum) || (targetNum ?? 0) <= 0)) {
      setRtError('Target hitungan harus angka lebih dari 0.');
      return;
    }

    const parsed = routineSchema.safeParse({
      title: rtTitle,
      zone: rtZone,
      isPrayerOrFast: rtIsPrayer,
      altTitle: rtAltTitle,
      targetCount: targetNum,
      targetUnit: rtUnit
    });

    if (!parsed.success) {
      setRtError(parsed.error.issues[0]?.message ?? 'Mohon lengkapi data rutinitas.');
      return;
    }

    setSaving(true);
    try {
      const now = Date.now();
      const count = await db.dailyRoutines.count();
      await db.dailyRoutines.add({
        id: createId(),
        title: parsed.data.title,
        altTitle: parsed.data.isPrayerOrFast
          ? parsed.data.altTitle?.trim() || 'Dzikir & doa ketenangan'
          : null,
        zone: parsed.data.zone,
        isPrayerOrFast: parsed.data.isPrayerOrFast,
        targetCount: parsed.data.targetCount,
        targetUnit: parsed.data.targetCount ? parsed.data.targetUnit?.trim() || 'kali' : null,
        orderIndex: count,
        isActive: true,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });
      setRtTitle('');
      setRtAltTitle('');
      setRtTargetRaw('');
      setRtUnit('');
      setRtIsPrayer(false);
      setRtError(null);
      closeQuickAdd();
      pushToast('Rutinitas harian baru berhasil ditambahkan.', 'success');
    } catch {
      setRtError('Gagal menyimpan rutinitas ke penyimpanan perangkat.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalSheet open={open} onClose={closeQuickAdd} title="Catat Cepat">
      <div
        role="tablist"
        aria-label="Pilih jenis catatan"
        className="mb-4 flex gap-2 overflow-x-auto pb-1"
      >
        {(
          [
            { id: 'transaksi', label: 'Catat Transaksi' },
            { id: 'tugas', label: 'Tambah Tugas' },
            { id: 'rutinitas', label: 'Tambah Rutinitas' }
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => switchTab(tab.id)}
            className={[
              'min-h-[44px] shrink-0 rounded-[var(--r-input)] border px-3.5 py-2 text-sm font-semibold',
              activeTab === tab.id
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
            ].join(' ')}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'transaksi' && (
        <form onSubmit={handleTxSubmit} noValidate>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="qa-tx-type" label="Jenis transaksi">
              <select
                id="qa-tx-type"
                className={INPUT_CLASS}
                value={txType}
                onChange={(e) => {
                  setTxType(e.target.value as TransactionType);
                  setIsSplitMode(false);
                }}
              >
                <option value="expense">Pengeluaran</option>
                <option value="sedekah">Sedekah &amp; Infaq</option>
                <option value="income">Pemasukan</option>
              </select>
            </FormField>

            <FormField id="qa-tx-date" label="Tanggal">
              <input
                id="qa-tx-date"
                type="date"
                className={INPUT_CLASS}
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
              />
            </FormField>
          </div>

          <FormField id="qa-tx-wallet" label="Dompet / Rekening">
            <select
              id="qa-tx-wallet"
              className={INPUT_CLASS}
              value={txWalletId}
              onChange={(e) => setTxWalletId(e.target.value)}
            >
              {(wallets ?? []).map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </FormField>

          {!isSplitMode ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField id="qa-tx-amount" label="Nominal (Rp)" error={txError}>
                  <input
                    id="qa-tx-amount"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    className={INPUT_CLASS}
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="Contoh: 75000"
                    required
                  />
                </FormField>

                <FormField id="qa-tx-cat" label="Kategori">
                  <select
                    id="qa-tx-cat"
                    className={INPUT_CLASS}
                    value={txCategoryId}
                    onChange={(e) => setTxCategoryId(e.target.value)}
                  >
                    {eligibleCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              <FormField id="qa-tx-note" label="Catatan singkat">
                <input
                  id="qa-tx-note"
                  type="text"
                  className={INPUT_CLASS}
                  value={txNote}
                  onChange={(e) => setTxNote(e.target.value)}
                  placeholder="Contoh: Belanja sayur dan tempe di pasar"
                  required
                />
              </FormField>
            </>
          ) : (
            <div className="mb-3 rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-semibold">Rincian Split Transaksi</span>
                <button
                  type="button"
                  onClick={() => setIsSplitMode(false)}
                  className="text-xs font-semibold text-[var(--accent)] underline"
                >
                  Kembali ke tunggal
                </button>
              </div>
              {splitLines.map((line, idx) => (
                <div
                  key={line.id}
                  className="mb-2.5 grid grid-cols-1 gap-2 border-b border-[var(--border-hairline)] pb-2.5 last:mb-0 last:border-0 last:pb-0 sm:grid-cols-[1fr_110px_auto]"
                >
                  <select
                    aria-label={`Kategori baris ${idx + 1}`}
                    className={INPUT_CLASS}
                    value={line.categoryId}
                    onChange={(e) =>
                      setSplitLines((prev) =>
                        prev.map((l) =>
                          l.id === line.id ? { ...l, categoryId: e.target.value } : l
                        )
                      )
                    }
                  >
                    {eligibleCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label={`Nominal baris ${idx + 1}`}
                    type="number"
                    inputMode="numeric"
                    min="1"
                    className={INPUT_CLASS}
                    value={line.amount}
                    onChange={(e) =>
                      setSplitLines((prev) =>
                        prev.map((l) =>
                          l.id === line.id ? { ...l, amount: e.target.value } : l
                        )
                      )
                    }
                    placeholder="Nominal"
                  />
                  {splitLines.length > 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSplitLines((prev) => prev.filter((l) => l.id !== line.id))
                      }
                      aria-label={`Hapus baris ${idx + 1}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] text-[var(--danger)]"
                    >
                      <Trash size={17} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
              <Button
                variant="secondary"
                onClick={() =>
                  setSplitLines((prev) => [
                    ...prev,
                    {
                      id: createId(),
                      categoryId: eligibleCategories[0]?.id ?? '',
                      amount: '',
                      note: ''
                    }
                  ])
                }
                className="mt-2"
              >
                <Plus size={16} aria-hidden="true" />
                <span>Tambah baris kategori</span>
              </Button>
              {txError && (
                <p role="alert" className="mb-0 mt-2 text-xs font-semibold text-[var(--danger)]">
                  {txError}
                </p>
              )}
            </div>
          )}

          <FormField
            id="qa-tx-tags"
            label="Label / Tag (opsional, pisahkan dengan koma)"
          >
            <input
              id="qa-tx-tags"
              type="text"
              className={INPUT_CLASS}
              value={txTagsRaw}
              onChange={(e) => setTxTagsRaw(e.target.value)}
              placeholder="Contoh: dapur, mingguan"
            />
          </FormField>

          <div className="mb-3 flex justify-end">
            {!isSplitMode && txType !== 'income' && (
              <button
                type="button"
                onClick={enableSplitMode}
                className="min-h-[36px] border-0 bg-transparent text-xs font-semibold text-[var(--accent)] underline underline-offset-2"
              >
                Bagi 1 struk ke beberapa kategori (Split)
              </button>
            )}
          </div>

          <Button type="submit" fullWidth disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Transaksi'}
          </Button>
        </form>
      )}

      {activeTab === 'tugas' && (
        <form onSubmit={handleTaskSubmit} noValidate>
          <FormField id="qa-task-title" label="Apa yang ingin diselesaikan?" error={taskError}>
            <input
              id="qa-task-title"
              type="text"
              className={INPUT_CLASS}
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Contoh: Susun daftar belanja sayur 3 hari"
              required
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="qa-task-date" label="Tanggal">
              <input
                id="qa-task-date"
                type="date"
                className={INPUT_CLASS}
                value={taskDate}
                onChange={(e) => setTaskDate(e.target.value)}
              />
            </FormField>

            <FormField id="qa-task-zone" label="Waktu pelaksanaan">
              <select
                id="qa-task-zone"
                className={INPUT_CLASS}
                value={taskZone}
                onChange={(e) => setTaskZone(e.target.value as RoutineZone)}
              >
                {ROUTINE_ZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <label
            htmlFor="qa-task-priority"
            className="mb-4 flex min-h-[44px] items-center gap-3 rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-medium"
          >
            <input
              id="qa-task-priority"
              type="checkbox"
              checked={taskPriority}
              onChange={(e) => setTaskPriority(e.target.checked)}
              className="h-5 w-5 accent-[var(--sage)]"
            />
            <span>Tandai sebagai Prioritas Utama hari ini</span>
          </label>

          <Button type="submit" fullWidth disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Rencana'}
          </Button>
        </form>
      )}

      {activeTab === 'rutinitas' && (
        <form onSubmit={handleRoutineSubmit} noValidate>
          <FormField id="qa-rt-title" label="Nama rutinitas harian" error={rtError}>
            <input
              id="qa-rt-title"
              type="text"
              className={INPUT_CLASS}
              value={rtTitle}
              onChange={(e) => setRtTitle(e.target.value)}
              placeholder="Contoh: Dzikir pagi setelah Subuh"
              required
            />
          </FormField>

          <FormField id="qa-rt-zone" label="Blok waktu sholat">
            <select
              id="qa-rt-zone"
              className={INPUT_CLASS}
              value={rtZone}
              onChange={(e) => setRtZone(e.target.value as RoutineZone)}
            >
              {ROUTINE_ZONES.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.label}
                </option>
              ))}
            </select>
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField id="qa-rt-target" label="Target hitungan (opsional)">
              <input
                id="qa-rt-target"
                type="number"
                inputMode="numeric"
                min="1"
                className={INPUT_CLASS}
                value={rtTargetRaw}
                onChange={(e) => setRtTargetRaw(e.target.value)}
                placeholder="Misal: 4"
              />
            </FormField>
            <FormField id="qa-rt-unit" label="Satuan (opsional)">
              <input
                id="qa-rt-unit"
                type="text"
                className={INPUT_CLASS}
                value={rtUnit}
                onChange={(e) => setRtUnit(e.target.value)}
                placeholder="halaman / gelas"
              />
            </FormField>
          </div>

          <label
            htmlFor="qa-rt-prayer"
            className="mb-3 flex min-h-[44px] items-center gap-3 rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-medium"
          >
            <input
              id="qa-rt-prayer"
              type="checkbox"
              checked={rtIsPrayer}
              onChange={(e) => setRtIsPrayer(e.target.checked)}
              className="h-5 w-5 accent-[var(--sage)]"
            />
            <span>Ibadah sholat/puasa (dijeda otomatis saat Mode Haid aktif)</span>
          </label>

          {rtIsPrayer && (
            <FormField
              id="qa-rt-alt"
              label="Amalan pengganti saat Mode Haid"
              hint="Ditampilkan secara otomatis agar rutinitas tetap tenang saat udzur."
            >
              <input
                id="qa-rt-alt"
                type="text"
                className={INPUT_CLASS}
                value={rtAltTitle}
                onChange={(e) => setRtAltTitle(e.target.value)}
                placeholder="Contoh: Dzikir & menyimak murottal 10 menit"
              />
            </FormField>
          )}

          <Button type="submit" fullWidth disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Rutinitas'}
          </Button>
        </form>
      )}
    </ModalSheet>
  );
}
