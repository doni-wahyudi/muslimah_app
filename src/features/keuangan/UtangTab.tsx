import { useState, type FormEvent } from 'react';
import { Plus, HandCoins, Trash } from '@phosphor-icons/react';
import { db } from '@/db/db';
import type { DebtRecord, DebtType, FinanceCategory, Wallet } from '@/db/types';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { ModalSheet } from '@/components/ui/ModalSheet';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { EmptyState } from '@/components/ui/StateViews';
import { useUiStore } from '@/stores/useUiStore';
import { formatRupiah } from '@/utils/currency';
import { formatDateShortIndo, toDateKey } from '@/utils/date';
import { createId } from '@/utils/id';
import { getDebtRemaining } from './financeMath';

interface UtangTabProps {
  debts: DebtRecord[];
  wallets: Wallet[];
  categories: FinanceCategory[];
}

export function UtangTab({ debts, wallets, categories }: UtangTabProps) {
  const pushToast = useUiStore((s) => s.pushToast);

  const [filter, setFilter] = useState<'all' | 'receivable' | 'payable' | 'paid'>('all');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [payDebt, setPayDebt] = useState<DebtRecord | null>(null);

  // Add debt form
  const [dType, setDType] = useState<DebtType>('receivable');
  const [dPerson, setDPerson] = useState('');
  const [dAmount, setDAmount] = useState('');
  const [dDue, setDDue] = useState('');
  const [dNote, setDNote] = useState('');
  const [dWalletId, setDWalletId] = useState(wallets[0]?.id ?? '');
  const [dLinkWallet, setDLinkWallet] = useState(false);
  const [dError, setDError] = useState<string | null>(null);

  // Payment form
  const [payAmount, setPayAmount] = useState('');
  const [payWalletId, setPayWalletId] = useState(wallets[0]?.id ?? '');
  const [payNote, setPayNote] = useState('');
  const [payError, setPayError] = useState<string | null>(null);

  const totalPiutang = debts
    .filter((d) => d.type === 'receivable' && !d.isPaid)
    .reduce((sum, d) => sum + getDebtRemaining(d), 0);

  const totalUtang = debts
    .filter((d) => d.type === 'payable' && !d.isPaid)
    .reduce((sum, d) => sum + getDebtRemaining(d), 0);

  const filtered = debts
    .filter((d) => {
      if (filter === 'paid') return d.isPaid;
      if (filter === 'receivable') return d.type === 'receivable' && !d.isPaid;
      if (filter === 'payable') return d.type === 'payable' && !d.isPaid;
      return true;
    })
    .sort((a, b) => Number(a.isPaid) - Number(b.isPaid) || b.createdAt - a.createdAt);

  const fallbackIncomeCat = categories.find((c) => c.type === 'income')?.id ?? '';
  const fallbackExpenseCat = categories.find((c) => c.type === 'expense')?.id ?? '';

  const handleAddDebt = async (e: FormEvent) => {
    e.preventDefault();
    const amt = Number(dAmount);
    if (!dPerson.trim() || !amt || amt <= 0) {
      setDError('Tuliskan nama pihak terkait dan nominal lebih dari Rp 0.');
      return;
    }

    const now = Date.now();
    const debtId = createId();
    await db.transaction('rw', db.debts, db.transactions, async () => {
      await db.debts.add({
        id: debtId,
        type: dType,
        personName: dPerson.trim(),
        totalAmount: Math.round(amt),
        dueDate: dDue || null,
        note: dNote.trim() || null,
        walletId: dLinkWallet ? dWalletId : null,
        isPaid: false,
        payments: [],
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });

      if (dLinkWallet && dWalletId) {
        await db.transactions.add({
          id: createId(),
          type: dType === 'receivable' ? 'expense' : 'income',
          amount: Math.round(amt),
          categoryId: dType === 'receivable' ? fallbackExpenseCat : fallbackIncomeCat,
          walletId: dWalletId,
          dateKey: toDateKey(),
          note:
            dType === 'receivable'
              ? `Pinjaman diberikan ke ${dPerson.trim()}`
              : `Pinjaman diterima dari ${dPerson.trim()}`,
          tags: ['qardh'],
          splitGroupId: null,
          recurringRuleId: null,
          debtId,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          syncStatus: 'local'
        });
      }
    });

    setDPerson('');
    setDAmount('');
    setDDue('');
    setDNote('');
    setDError(null);
    setAddModalOpen(false);
    pushToast('Catatan utang/piutang berhasil disimpan.', 'success');
  };

  const handleRecordPayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!payDebt) return;
    const remaining = getDebtRemaining(payDebt);
    const amt = Math.round(Number(payAmount));
    if (!amt || amt <= 0) {
      setPayError('Nominal cicilan harus lebih dari Rp 0.');
      return;
    }
    if (amt > remaining) {
      setPayError(`Nominal melebihi sisa tanggungan (${formatRupiah(remaining)}).`);
      return;
    }

    const now = Date.now();
    const todayKey = toDateKey();
    const txId = payWalletId ? createId() : null;
    const newPayment = {
      id: createId(),
      amount: amt,
      dateKey: todayKey,
      walletId: payWalletId || null,
      transactionId: txId,
      note: payNote.trim() || null,
      createdAt: now
    };

    const nextPayments = [...payDebt.payments, newPayment];
    const nextRemaining = Math.max(0, remaining - amt);
    const isNowPaid = nextRemaining === 0;

    await db.transaction('rw', db.debts, db.transactions, async () => {
      await db.debts.update(payDebt.id, {
        payments: nextPayments,
        isPaid: isNowPaid,
        updatedAt: now,
        syncStatus: 'pending'
      });

      if (txId && payWalletId) {
        await db.transactions.add({
          id: txId,
          type: payDebt.type === 'receivable' ? 'income' : 'expense',
          amount: amt,
          categoryId:
            payDebt.type === 'receivable' ? fallbackIncomeCat : fallbackExpenseCat,
          walletId: payWalletId,
          dateKey: todayKey,
          note:
            payDebt.type === 'receivable'
              ? `Pelunasan piutang dari ${payDebt.personName}`
              : `Cicilan utang ke ${payDebt.personName}`,
          tags: ['qardh'],
          splitGroupId: null,
          recurringRuleId: null,
          debtId: payDebt.id,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          syncStatus: 'local'
        });
      }
    });

    setPayDebt(null);
    setPayAmount('');
    setPayNote('');
    setPayError(null);
    pushToast(
      isNowPaid
        ? `Alhamdulillah, catatan dengan ${payDebt.personName} telah lunas.`
        : `Cicilan ${formatRupiah(amt)} tercatat. Sisa ${formatRupiah(nextRemaining)}.`,
      'success'
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <PaperCard>
          <span className="text-xs text-[var(--ink-muted)]">Piutang belum kembali (orang berutang ke Anda)</span>
          <p className="safa-figure mb-0 mt-1 text-[var(--sage)]">{formatRupiah(totalPiutang)}</p>
        </PaperCard>
        <PaperCard>
          <span className="text-xs text-[var(--ink-muted)]">Utang belum lunas (amanah Anda ke pihak lain)</span>
          <p className="safa-figure mb-0 mt-1 text-[var(--danger)]">{formatRupiah(totalUtang)}</p>
        </PaperCard>
      </div>

      <PaperCard>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter buku utang">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'receivable', label: 'Piutang' },
                { id: 'payable', label: 'Utang' },
                { id: 'paid', label: 'Lunas' }
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={[
                  'min-h-[44px] shrink-0 rounded-[var(--r-input)] border px-3 py-1.5 text-sm font-semibold',
                  filter === f.id
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                ].join(' ')}
              >
                {f.label}
              </button>
            ))}
          </div>

          <Button variant="primary" onClick={() => setAddModalOpen(true)}>
            <Plus size={17} aria-hidden="true" />
            <span>Catat Utang / Piutang</span>
          </Button>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="Belum ada catatan di Buku Qardh"
            description="Mencatat utang dan piutang secara rapi membantu menjaga amanah dan silaturahmi."
            actionLabel="Catat Utang / Piutang"
            onAction={() => setAddModalOpen(true)}
          />
        ) : (
          <ul className="ruled-list">
            {filtered.map((debt) => {
              const remaining = getDebtRemaining(debt);
              const paidTotal = debt.totalAmount - remaining;
              return (
                <li
                  key={debt.id}
                  className="ruled-item flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{debt.personName}</span>
                      <StatusTag
                        tone={
                          debt.isPaid
                            ? 'safe'
                            : debt.type === 'receivable'
                              ? 'safe'
                              : 'warn'
                        }
                        showIcon={false}
                      >
                        {debt.isPaid ? 'Lunas' : debt.type === 'receivable' ? 'Piutang' : 'Utang'}
                      </StatusTag>
                    </div>
                    <span className="tabular mt-0.5 block text-xs text-[var(--ink-muted)]">
                      Sisa {formatRupiah(remaining)} dari {formatRupiah(debt.totalAmount)}
                      {paidTotal > 0 ? ` (Terbayar ${formatRupiah(paidTotal)})` : ''}
                      {debt.dueDate ? ` \u00B7 Tempo ${formatDateShortIndo(debt.dueDate)}` : ''}
                    </span>
                    {debt.note && (
                      <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">{debt.note}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!debt.isPaid && (
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setPayDebt(debt);
                          setPayAmount(String(remaining));
                          setPayError(null);
                        }}
                      >
                        <HandCoins size={17} aria-hidden="true" />
                        <span>Catat Cicilan</span>
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        void db.debts.update(debt.id, {
                          deletedAt: Date.now(),
                          updatedAt: Date.now()
                        })
                      }
                      aria-label={`Hapus catatan ${debt.personName}`}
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

      {/* Add Debt Modal */}
      <ModalSheet
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Catat Utang atau Piutang (Qardh)"
      >
        <form onSubmit={handleAddDebt} noValidate>
          <FormField id="debt-type" label="Jenis catatan">
            <select
              id="debt-type"
              className={INPUT_CLASS}
              value={dType}
              onChange={(e) => setDType(e.target.value as DebtType)}
            >
              <option value="receivable">Piutang (orang lain berutang ke Anda)</option>
              <option value="payable">Utang (Anda berutang ke pihak lain)</option>
            </select>
          </FormField>
          <FormField id="debt-person" label="Nama pihak terkait" error={dError}>
            <input
              id="debt-person"
              type="text"
              className={INPUT_CLASS}
              value={dPerson}
              onChange={(e) => setDPerson(e.target.value)}
              placeholder="Contoh: Mbak Rahma"
            />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="debt-amt" label="Nominal total (Rp)">
              <input
                id="debt-amt"
                type="number"
                inputMode="numeric"
                min="1"
                className={INPUT_CLASS}
                value={dAmount}
                onChange={(e) => setDAmount(e.target.value)}
                placeholder="250000"
              />
            </FormField>
            <FormField id="debt-due" label="Tanggal tempo (opsional)">
              <input
                id="debt-due"
                type="date"
                className={INPUT_CLASS}
                value={dDue}
                onChange={(e) => setDDue(e.target.value)}
              />
            </FormField>
          </div>
          <FormField id="debt-note" label="Keterangan (opsional)">
            <input
              id="debt-note"
              type="text"
              className={INPUT_CLASS}
              value={dNote}
              onChange={(e) => setDNote(e.target.value)}
              placeholder="Contoh: Titipan beli buku kajian"
            />
          </FormField>

          <label
            htmlFor="debt-link-wallet"
            className="mb-3 flex min-h-[44px] items-center gap-3 rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
          >
            <input
              id="debt-link-wallet"
              type="checkbox"
              checked={dLinkWallet}
              onChange={(e) => setDLinkWallet(e.target.checked)}
              className="h-5 w-5 accent-[var(--sage)]"
            />
            <span>Catat mutasi dana ini langsung ke saldo dompet</span>
          </label>

          {dLinkWallet && (
            <FormField id="debt-wallet" label="Pilih dompet">
              <select
                id="debt-wallet"
                className={INPUT_CLASS}
                value={dWalletId}
                onChange={(e) => setDWalletId(e.target.value)}
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </FormField>
          )}

          <Button type="submit" fullWidth>
            Simpan Catatan Qardh
          </Button>
        </form>
      </ModalSheet>

      {/* Record Installment Modal */}
      <ModalSheet
        open={Boolean(payDebt)}
        onClose={() => setPayDebt(null)}
        title={payDebt ? `Catat Cicilan: ${payDebt.personName}` : 'Catat Cicilan'}
      >
        <form onSubmit={handleRecordPayment} noValidate>
          <FormField id="pay-amt" label="Nominal cicilan / pelunasan (Rp)" error={payError}>
            <input
              id="pay-amt"
              type="number"
              inputMode="numeric"
              min="1"
              className={INPUT_CLASS}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
            />
          </FormField>
          <FormField id="pay-wallet" label="Dompet terkait (otomatis memperbarui saldo)">
            <select
              id="pay-wallet"
              className={INPUT_CLASS}
              value={payWalletId}
              onChange={(e) => setPayWalletId(e.target.value)}
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="pay-note" label="Catatan cicilan (opsional)">
            <input
              id="pay-note"
              type="text"
              className={INPUT_CLASS}
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              placeholder="Contoh: Transfer tahap pertama"
            />
          </FormField>
          <Button type="submit" fullWidth>
            Simpan Cicilan
          </Button>
        </form>
      </ModalSheet>
    </div>
  );
}
