import { useState, type FormEvent } from 'react';
import { ArrowsLeftRight, Plus, Trash, CheckCircle, PiggyBank } from '@phosphor-icons/react';
import { db } from '@/db/db';
import type {
  BillReminder,
  FinanceCategory,
  RecurringFrequency,
  RecurringRule,
  SavingsGoal,
  SavingsPurpose,
  Transaction,
  TransactionType,
  Wallet,
  WalletTransfer,
  WalletType
} from '@/db/types';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { ModalSheet } from '@/components/ui/ModalSheet';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { useUiStore } from '@/stores/useUiStore';
import { formatRupiah } from '@/utils/currency';
import { formatDateShortIndo, toDateKey } from '@/utils/date';
import { createId } from '@/utils/id';
import { calculateWalletBalance, getUpcomingBills } from './financeMath';

interface DompetTabProps {
  wallets: Wallet[];
  categories: FinanceCategory[];
  allTransactions: Transaction[];
  transfers: WalletTransfer[];
  bills: BillReminder[];
  recurringRules: RecurringRule[];
  savingsGoals: SavingsGoal[];
}

export function DompetTab({
  wallets,
  categories,
  allTransactions,
  transfers,
  bills,
  recurringRules,
  savingsGoals
}: DompetTabProps) {
  const pushToast = useUiStore((s) => s.pushToast);

  // Modals
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [recurringModalOpen, setRecurringModalOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [topUpGoal, setTopUpGoal] = useState<SavingsGoal | null>(null);
  const [topUpAmount, setTopUpAmount] = useState('');

  // Wallet form
  const [wName, setWName] = useState('');
  const [wType, setWType] = useState<WalletType>('bank');
  const [wBalance, setWBalance] = useState('0');
  const [wError, setWError] = useState<string | null>(null);

  // Transfer form
  const [trFrom, setTrFrom] = useState(wallets[0]?.id ?? '');
  const [trTo, setTrTo] = useState(wallets[1]?.id ?? wallets[0]?.id ?? '');
  const [trAmount, setTrAmount] = useState('');
  const [trNote, setTrNote] = useState('');
  const [trError, setTrError] = useState<string | null>(null);

  // Bill form
  const [bName, setBName] = useState('');
  const [bAmount, setBAmount] = useState('');
  const [bDueDay, setBDueDay] = useState('15');
  const [bError, setBError] = useState<string | null>(null);

  // Recurring form
  const [recTitle, setRecTitle] = useState('');
  const [recType, setRecType] = useState<TransactionType>('expense');
  const [recAmount, setRecAmount] = useState('');
  const [recFreq, setRecFreq] = useState<RecurringFrequency>('monthly');
  const [recError, setRecError] = useState<string | null>(null);

  // Savings goal form
  const [gName, setGName] = useState('');
  const [gTarget, setGTarget] = useState('');
  const [gPurpose, setGPurpose] = useState<SavingsPurpose>('darurat');
  const [gDeadline, setGDeadline] = useState('');
  const [gError, setGError] = useState<string | null>(null);

  const defaultExpenseCat = categories.find((c) => c.type === 'expense')?.id ?? '';
  const defaultIncomeCat = categories.find((c) => c.type === 'income')?.id ?? '';
  const defaultWalletId = wallets[0]?.id ?? '';
  const upcomingBills = getUpcomingBills(bills);

  const handleAddWallet = async (e: FormEvent) => {
    e.preventDefault();
    if (!wName.trim()) {
      setWError('Tuliskan nama dompet atau rekening.');
      return;
    }
    const now = Date.now();
    await db.wallets.add({
      id: createId(),
      name: wName.trim(),
      type: wType,
      initialBalance: Math.round(Number(wBalance) || 0),
      manualAdjustment: 0,
      note: null,
      isDefault: false,
      orderIndex: wallets.length,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setWName('');
    setWBalance('0');
    setWError(null);
    setWalletModalOpen(false);
    pushToast('Dompet baru berhasil ditambahkan.', 'success');
  };

  const handleTransfer = async (e: FormEvent) => {
    e.preventDefault();
    const amt = Number(trAmount);
    if (!trFrom || !trTo || trFrom === trTo) {
      setTrError('Pilih dua dompet yang berbeda untuk transfer.');
      return;
    }
    if (!amt || amt <= 0) {
      setTrError('Nominal transfer harus lebih dari Rp 0.');
      return;
    }
    const now = Date.now();
    await db.walletTransfers.add({
      id: createId(),
      fromWalletId: trFrom,
      toWalletId: trTo,
      amount: Math.round(amt),
      dateKey: toDateKey(),
      note: trNote.trim() || 'Transfer antar-dompet',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setTrAmount('');
    setTrNote('');
    setTrError(null);
    setTransferModalOpen(false);
    pushToast(`Transfer ${formatRupiah(amt)} berhasil dicatat.`, 'success');
  };

  const handleAddBill = async (e: FormEvent) => {
    e.preventDefault();
    const amt = Number(bAmount);
    const day = Math.min(31, Math.max(1, Number.parseInt(bDueDay, 10) || 1));
    if (!bName.trim() || !amt || amt <= 0) {
      setBError('Isi nama tagihan dan perkiraan nominal lebih dari Rp 0.');
      return;
    }
    const now = Date.now();
    await db.billReminders.add({
      id: createId(),
      name: bName.trim(),
      amount: Math.round(amt),
      dueDay: day,
      categoryId: defaultExpenseCat,
      walletId: defaultWalletId,
      lastPaidCycleKey: null,
      isActive: true,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setBName('');
    setBAmount('');
    setBError(null);
    setBillModalOpen(false);
    pushToast('Pengingat tagihan berhasil disimpan.', 'success');
  };

  const handleAddRecurring = async (e: FormEvent) => {
    e.preventDefault();
    const amt = Number(recAmount);
    if (!recTitle.trim() || !amt || amt <= 0) {
      setRecError('Isi nama transaksi rutin dan nominal lebih dari Rp 0.');
      return;
    }
    const now = Date.now();
    await db.recurringRules.add({
      id: createId(),
      title: recTitle.trim(),
      type: recType,
      amount: Math.round(amt),
      categoryId: recType === 'income' ? defaultIncomeCat : defaultExpenseCat,
      walletId: defaultWalletId,
      frequency: recFreq,
      startDate: toDateKey(),
      lastGeneratedDate: null,
      isActive: true,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setRecTitle('');
    setRecAmount('');
    setRecError(null);
    setRecurringModalOpen(false);
    pushToast('Aturan transaksi rutin ditambahkan.', 'success');
  };

  const handleAddGoal = async (e: FormEvent) => {
    e.preventDefault();
    const target = Number(gTarget);
    if (!gName.trim() || !target || target <= 0) {
      setGError('Isi nama target tabungan dan nominal target.');
      return;
    }
    const now = Date.now();
    await db.savingsGoals.add({
      id: createId(),
      name: gName.trim(),
      targetAmount: Math.round(target),
      currentAmount: 0,
      deadline: gDeadline || null,
      purpose: gPurpose,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setGName('');
    setGTarget('');
    setGDeadline('');
    setGError(null);
    setGoalModalOpen(false);
    pushToast('Target tabungan baru berhasil dibuat.', 'success');
  };

  const handleConfirmTopUp = async (e: FormEvent) => {
    e.preventDefault();
    if (!topUpGoal) return;
    const amt = Number(topUpAmount);
    if (!amt || amt <= 0) return;
    await db.savingsGoals.update(topUpGoal.id, {
      currentAmount: topUpGoal.currentAmount + Math.round(amt),
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
    setTopUpGoal(null);
    setTopUpAmount('');
    pushToast(`Tabungan "${topUpGoal.name}" bertambah ${formatRupiah(amt)}.`, 'success');
  };

  const handleMarkBillPaid = async (bill: BillReminder) => {
    const todayKey = toDateKey();
    const now = Date.now();
    await db.transaction('rw', db.billReminders, db.transactions, async () => {
      await db.billReminders.update(bill.id, {
        lastPaidCycleKey: todayKey.slice(0, 7),
        updatedAt: now,
        syncStatus: 'pending'
      });
      await db.transactions.add({
        id: createId(),
        type: 'expense',
        amount: bill.amount,
        categoryId: bill.categoryId || defaultExpenseCat,
        walletId: bill.walletId || defaultWalletId,
        dateKey: todayKey,
        note: `Bayar tagihan: ${bill.name}`,
        tags: ['tagihan'],
        splitGroupId: null,
        recurringRuleId: null,
        debtId: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });
    });
    pushToast(`Tagihan "${bill.name}" lunas dan dicatat ke transaksi.`, 'success');
  };

  return (
    <div className="space-y-4">
      {/* Wallets & Transfers */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <PaperCard>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display m-0 text-[1.08rem] font-semibold">Dompet &amp; Rekening</h2>
              <span className="text-xs text-[var(--ink-muted)]">{wallets.length} akun aktif</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => setTransferModalOpen(true)}>
                <ArrowsLeftRight size={16} aria-hidden="true" />
                <span>Transfer</span>
              </Button>
              <Button variant="primary" onClick={() => setWalletModalOpen(true)}>
                <Plus size={16} aria-hidden="true" />
                <span>Dompet</span>
              </Button>
            </div>
          </div>

          <ul className="ruled-list">
            {wallets.map((w) => {
              const bal = calculateWalletBalance(w, allTransactions, transfers);
              return (
                <li
                  key={w.id}
                  className="ruled-item flex items-center justify-between gap-2 py-2.5"
                >
                  <div>
                    <span className="block font-semibold">{w.name}</span>
                    <span className="block text-xs text-[var(--ink-muted)]">
                      {w.note ??
                        (w.type === 'cash'
                          ? 'Tunai'
                          : w.type === 'bank'
                            ? 'Bank'
                            : w.type === 'ewallet'
                              ? 'E-Wallet'
                              : 'Lainnya')}
                    </span>
                  </div>
                  <strong className="tabular text-sm">{formatRupiah(bal)}</strong>
                </li>
              );
            })}
          </ul>
        </PaperCard>

        {/* Savings Goals */}
        <PaperCard>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display m-0 text-[1.08rem] font-semibold">
                Target Tabungan &amp; Ibadah
              </h2>
              <span className="text-xs text-[var(--ink-muted)]">
                Dana darurat, qurban, umrah, pendidikan
              </span>
            </div>
            <Button variant="secondary" onClick={() => setGoalModalOpen(true)}>
              <Plus size={16} aria-hidden="true" />
              <span>Target</span>
            </Button>
          </div>

          {savingsGoals.length === 0 ? (
            <p className="m-0 text-sm text-[var(--ink-muted)]">
              Belum ada target tabungan. Buat pos khusus untuk Qurban, Dana Darurat, atau Umrah.
            </p>
          ) : (
            <div className="space-y-3">
              {savingsGoals.map((g) => {
                const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
                return (
                  <div
                    key={g.id}
                    className="rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="block font-semibold">{g.name}</span>
                        <span className="tabular text-xs text-[var(--ink-muted)]">
                          {formatRupiah(g.currentAmount)} dari {formatRupiah(g.targetAmount)} ({pct}%)
                          {g.deadline ? ` \u00B7 Target ${formatDateShortIndo(g.deadline)}` : ''}
                        </span>
                      </div>
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setTopUpGoal(g);
                          setTopUpAmount('');
                        }}
                      >
                        <PiggyBank size={16} aria-hidden="true" />
                        <span>Isi</span>
                      </Button>
                    </div>
                    <div
                      className="mt-2 h-2 w-full overflow-hidden rounded bg-[var(--bg-subtle)]"
                      aria-hidden="true"
                    >
                      <div
                        className="h-full rounded bg-[var(--sage)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </PaperCard>
      </div>

      {/* Bill Reminders & Recurring Rules */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <PaperCard>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display m-0 text-[1.08rem] font-semibold">Pengingat Tagihan</h2>
            <Button variant="secondary" onClick={() => setBillModalOpen(true)}>
              <Plus size={16} aria-hidden="true" />
              <span>Tagihan</span>
            </Button>
          </div>
          {upcomingBills.length === 0 ? (
            <p className="m-0 text-sm text-[var(--ink-muted)]">
              Belum ada pengingat tagihan bulanan (listrik, air, SPP, internet).
            </p>
          ) : (
            <ul className="ruled-list">
              {upcomingBills.map(({ bill, isPaidThisMonth }) => (
                <li
                  key={bill.id}
                  className="ruled-item flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div>
                    <span className="block font-medium">{bill.name}</span>
                    <span className="tabular text-xs text-[var(--ink-muted)]">
                      Tanggal {bill.dueDay} tiap bulan &middot; {formatRupiah(bill.amount)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isPaidThisMonth ? (
                      <StatusTag tone="safe">Lunas bulan ini</StatusTag>
                    ) : (
                      <Button variant="secondary" onClick={() => void handleMarkBillPaid(bill)}>
                        <CheckCircle size={16} aria-hidden="true" />
                        <span>Bayar</span>
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        void db.billReminders.update(bill.id, {
                          deletedAt: Date.now(),
                          updatedAt: Date.now()
                        })
                      }
                      aria-label={`Hapus pengingat ${bill.name}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                    >
                      <Trash size={16} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </PaperCard>

        <PaperCard>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display m-0 text-[1.08rem] font-semibold">Transaksi Rutin</h2>
            <Button variant="secondary" onClick={() => setRecurringModalOpen(true)}>
              <Plus size={16} aria-hidden="true" />
              <span>Aturan Rutin</span>
            </Button>
          </div>
          {recurringRules.length === 0 ? (
            <p className="m-0 text-sm text-[var(--ink-muted)]">
              Belum ada aturan otomatis. Gunakan untuk gaji bulanan atau infaq rutin mingguan.
            </p>
          ) : (
            <ul className="ruled-list">
              {recurringRules.map((rule) => (
                <li
                  key={rule.id}
                  className="ruled-item flex items-center justify-between gap-2 py-2.5"
                >
                  <div>
                    <span className="block font-medium">{rule.title}</span>
                    <span className="tabular text-xs text-[var(--ink-muted)]">
                      {formatRupiah(rule.amount)} &middot;{' '}
                      {rule.frequency === 'daily'
                        ? 'Harian'
                        : rule.frequency === 'weekly'
                          ? 'Mingguan'
                          : rule.frequency === 'monthly'
                            ? 'Bulanan'
                            : 'Tahunan'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void db.recurringRules.update(rule.id, {
                        deletedAt: Date.now(),
                        updatedAt: Date.now()
                      })
                    }
                    aria-label={`Hapus aturan rutin ${rule.title}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                  >
                    <Trash size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </PaperCard>
      </div>

      {/* Add Wallet Modal */}
      <ModalSheet
        open={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        title="Tambah Dompet atau Rekening"
      >
        <form onSubmit={handleAddWallet} noValidate>
          <FormField id="w-name" label="Nama dompet" error={wError}>
            <input
              id="w-name"
              type="text"
              className={INPUT_CLASS}
              value={wName}
              onChange={(e) => setWName(e.target.value)}
              placeholder="Contoh: Tabungan Haji BSI"
            />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="w-type" label="Jenis">
              <select
                id="w-type"
                className={INPUT_CLASS}
                value={wType}
                onChange={(e) => setWType(e.target.value as WalletType)}
              >
                <option value="bank">Rekening Bank</option>
                <option value="cash">Tunai</option>
                <option value="ewallet">E-Wallet</option>
                <option value="other">Lainnya</option>
              </select>
            </FormField>
            <FormField id="w-bal" label="Saldo awal (Rp)">
              <input
                id="w-bal"
                type="number"
                inputMode="numeric"
                className={INPUT_CLASS}
                value={wBalance}
                onChange={(e) => setWBalance(e.target.value)}
              />
            </FormField>
          </div>
          <Button type="submit" fullWidth>
            Simpan Dompet
          </Button>
        </form>
      </ModalSheet>

      {/* Transfer Modal */}
      <ModalSheet
        open={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        title="Transfer Antar-Dompet"
      >
        <form onSubmit={handleTransfer} noValidate>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="tr-from" label="Dari dompet">
              <select
                id="tr-from"
                className={INPUT_CLASS}
                value={trFrom}
                onChange={(e) => setTrFrom(e.target.value)}
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="tr-to" label="Ke dompet">
              <select
                id="tr-to"
                className={INPUT_CLASS}
                value={trTo}
                onChange={(e) => setTrTo(e.target.value)}
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField id="tr-amt" label="Nominal transfer (Rp)" error={trError}>
            <input
              id="tr-amt"
              type="number"
              inputMode="numeric"
              min="1"
              className={INPUT_CLASS}
              value={trAmount}
              onChange={(e) => setTrAmount(e.target.value)}
              placeholder="Contoh: 500000"
            />
          </FormField>
          <FormField id="tr-note" label="Catatan (opsional)">
            <input
              id="tr-note"
              type="text"
              className={INPUT_CLASS}
              value={trNote}
              onChange={(e) => setTrNote(e.target.value)}
              placeholder="Contoh: Tarik tunai belanja pasar"
            />
          </FormField>
          <Button type="submit" fullWidth>
            Catat Transfer
          </Button>
        </form>
      </ModalSheet>

      {/* Bill Modal */}
      <ModalSheet
        open={billModalOpen}
        onClose={() => setBillModalOpen(false)}
        title="Tambah Pengingat Tagihan"
      >
        <form onSubmit={handleAddBill} noValidate>
          <FormField id="b-name" label="Nama tagihan" error={bError}>
            <input
              id="b-name"
              type="text"
              className={INPUT_CLASS}
              value={bName}
              onChange={(e) => setBName(e.target.value)}
              placeholder="Contoh: Listrik PLN Rumah"
            />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="b-amt" label="Perkiraan nominal (Rp)">
              <input
                id="b-amt"
                type="number"
                inputMode="numeric"
                min="1"
                className={INPUT_CLASS}
                value={bAmount}
                onChange={(e) => setBAmount(e.target.value)}
                placeholder="400000"
              />
            </FormField>
            <FormField id="b-day" label="Tanggal jatuh tempo (1-31)">
              <input
                id="b-day"
                type="number"
                min="1"
                max="31"
                className={INPUT_CLASS}
                value={bDueDay}
                onChange={(e) => setBDueDay(e.target.value)}
              />
            </FormField>
          </div>
          <Button type="submit" fullWidth>
            Simpan Pengingat
          </Button>
        </form>
      </ModalSheet>

      {/* Recurring Modal */}
      <ModalSheet
        open={recurringModalOpen}
        onClose={() => setRecurringModalOpen(false)}
        title="Tambah Aturan Transaksi Rutin"
      >
        <form onSubmit={handleAddRecurring} noValidate>
          <FormField id="rec-title" label="Nama transaksi rutin" error={recError}>
            <input
              id="rec-title"
              type="text"
              className={INPUT_CLASS}
              value={recTitle}
              onChange={(e) => setRecTitle(e.target.value)}
              placeholder="Contoh: Infaq Jumat pekanan"
            />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="rec-type" label="Jenis">
              <select
                id="rec-type"
                className={INPUT_CLASS}
                value={recType}
                onChange={(e) => setRecType(e.target.value as TransactionType)}
              >
                <option value="expense">Pengeluaran</option>
                <option value="sedekah">Sedekah &amp; Infaq</option>
                <option value="income">Pemasukan</option>
              </select>
            </FormField>
            <FormField id="rec-freq" label="Frekuensi">
              <select
                id="rec-freq"
                className={INPUT_CLASS}
                value={recFreq}
                onChange={(e) => setRecFreq(e.target.value as RecurringFrequency)}
              >
                <option value="daily">Harian</option>
                <option value="weekly">Mingguan</option>
                <option value="monthly">Bulanan</option>
                <option value="yearly">Tahunan</option>
              </select>
            </FormField>
          </div>
          <FormField id="rec-amt" label="Nominal (Rp)">
            <input
              id="rec-amt"
              type="number"
              inputMode="numeric"
              min="1"
              className={INPUT_CLASS}
              value={recAmount}
              onChange={(e) => setRecAmount(e.target.value)}
              placeholder="50000"
            />
          </FormField>
          <Button type="submit" fullWidth>
            Simpan Aturan Rutin
          </Button>
        </form>
      </ModalSheet>

      {/* Savings Goal Modal */}
      <ModalSheet
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title="Buat Target Tabungan"
      >
        <form onSubmit={handleAddGoal} noValidate>
          <FormField id="g-name" label="Nama target" error={gError}>
            <input
              id="g-name"
              type="text"
              className={INPUT_CLASS}
              value={gName}
              onChange={(e) => setGName(e.target.value)}
              placeholder="Contoh: Tabungan Qurban 1448 H"
            />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="g-purpose" label="Tujuan">
              <select
                id="g-purpose"
                className={INPUT_CLASS}
                value={gPurpose}
                onChange={(e) => setGPurpose(e.target.value as SavingsPurpose)}
              >
                <option value="darurat">Dana Darurat</option>
                <option value="qurban">Qurban</option>
                <option value="umrah">Haji / Umrah</option>
                <option value="pendidikan">Pendidikan</option>
                <option value="lainnya">Lainnya</option>
              </select>
            </FormField>
            <FormField id="g-target" label="Nominal target (Rp)">
              <input
                id="g-target"
                type="number"
                inputMode="numeric"
                min="1"
                className={INPUT_CLASS}
                value={gTarget}
                onChange={(e) => setGTarget(e.target.value)}
                placeholder="3500000"
              />
            </FormField>
          </div>
          <FormField id="g-date" label="Target tanggal (opsional)">
            <input
              id="g-date"
              type="date"
              className={INPUT_CLASS}
              value={gDeadline}
              onChange={(e) => setGDeadline(e.target.value)}
            />
          </FormField>
          <Button type="submit" fullWidth>
            Simpan Target Tabungan
          </Button>
        </form>
      </ModalSheet>

      {/* Top-up Savings Modal */}
      <ModalSheet
        open={Boolean(topUpGoal)}
        onClose={() => setTopUpGoal(null)}
        title={topUpGoal ? `Isi Tabungan: ${topUpGoal.name}` : 'Isi Tabungan'}
      >
        <form onSubmit={handleConfirmTopUp}>
          <FormField id="topup-amt" label="Nominal tambahan (Rp)">
            <input
              id="topup-amt"
              type="number"
              inputMode="numeric"
              min="1"
              className={INPUT_CLASS}
              value={topUpAmount}
              onChange={(e) => setTopUpAmount(e.target.value)}
              placeholder="250000"
              required
            />
          </FormField>
          <Button type="submit" fullWidth>
            Tambahkan ke Progres Tabungan
          </Button>
        </form>
      </ModalSheet>
    </div>
  );
}
