import { useState, type FormEvent } from 'react';
import { SlidersHorizontal, CheckCircle } from '@phosphor-icons/react';
import { EditorialIllustration } from '@/components/ui/EditorialIllustration';
import { db } from '@/db/db';
import { assetUrl } from '@/utils/asset';
import type {
  BillReminder,
  FinanceCategory,
  Transaction,
  Wallet,
  WalletTransfer
} from '@/db/types';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { ModalSheet } from '@/components/ui/ModalSheet';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { EmptyState } from '@/components/ui/StateViews';
import { useUiStore } from '@/stores/useUiStore';
import { formatRupiah, formatRupiahDiscreet, parseRupiahInput } from '@/utils/currency';
import { formatDateShortIndo, toDateKey } from '@/utils/date';
import { createId } from '@/utils/id';
import {
  calculateCategoryBudgets,
  calculateWalletBalance,
  getUpcomingBills,
  type SalaryCycle
} from './financeMath';

interface RingkasanTabProps {
  cycle: SalaryCycle;
  wallets: Wallet[];
  categories: FinanceCategory[];
  allTransactions: Transaction[];
  cycleTransactions: Transaction[];
  transfers: WalletTransfer[];
  bills: BillReminder[];
  onOpenAllTransactions: () => void;
}

export function RingkasanTab({
  cycle,
  wallets,
  categories,
  allTransactions,
  cycleTransactions,
  transfers,
  bills,
  onOpenAllTransactions
}: RingkasanTabProps) {
  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const pushToast = useUiStore((s) => s.pushToast);
  const hideBalances = useUiStore((s) => s.hideBalances);

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [draftLimits, setDraftLimits] = useState<Record<string, string>>({});

  const totalBalance = wallets.reduce(
    (sum, w) => sum + calculateWalletBalance(w, allTransactions, transfers),
    0
  );

  const cycleIncome = cycleTransactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const cycleOutflow = cycleTransactions
    .filter((t) => t.type !== 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const budgetStatuses = calculateCategoryBudgets(categories, cycleTransactions);
  const upcomingBills = getUpcomingBills(bills).filter((b) => !b.isPaidThisMonth).slice(0, 3);
  const recentTx = [...cycleTransactions]
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey) || b.createdAt - a.createdAt)
    .slice(0, 5);

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const walletMap = new Map(wallets.map((w) => [w.id, w]));

  const expenseCategories = categories
    .filter((c) => c.type === 'expense' && !c.isArchived)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const openBudgetModal = () => {
    const initial: Record<string, string> = {};
    for (const c of expenseCategories) {
      initial[c.id] = c.budgetLimit ? String(c.budgetLimit) : '';
    }
    setDraftLimits(initial);
    setBudgetModalOpen(true);
  };

  const handleSaveBudgets = async (e: FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    await db.transaction('rw', db.categories, async () => {
      for (const c of expenseCategories) {
        const raw = draftLimits[c.id] ?? '';
        const val = parseRupiahInput(raw);
        await db.categories.update(c.id, {
          budgetLimit: val > 0 ? val : null,
          updatedAt: now,
          syncStatus: 'pending'
        });
      }
    });
    setBudgetModalOpen(false);
    pushToast('Batas pos anggaran berhasil diperbarui.', 'success');
  };

  const handleMarkBillPaid = async (bill: BillReminder) => {
    const todayKey = toDateKey();
    const monthKey = todayKey.slice(0, 7);
    const now = Date.now();
    await db.transaction('rw', db.billReminders, db.transactions, async () => {
      await db.billReminders.update(bill.id, {
        lastPaidCycleKey: monthKey,
        updatedAt: now,
        syncStatus: 'pending'
      });
      await db.transactions.add({
        id: createId(),
        type: 'expense',
        amount: bill.amount,
        categoryId: bill.categoryId,
        walletId: bill.walletId,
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
    pushToast(`Tagihan "${bill.name}" ditandai lunas dan dicatat ke pengeluaran.`, 'success');
  };

  return (
    <div className="safa-page-enter space-y-4">
      {/* Top 2-column summary on tablet/desktop */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <PaperCard>
          <span className="text-[0.8125rem] text-[var(--ink-muted)]">
            Total saldo seluruh dompet ({wallets.length} akun)
          </span>
          <p className="safa-figure mb-3 mt-1">
            {formatRupiahDiscreet(totalBalance, hideBalances)}
          </p>

          <div className="grid grid-cols-2 gap-2.5 border-t border-[var(--border-hairline)] pt-3">
            <div className="rounded-[var(--r-input)] bg-[var(--bg-canvas)] px-3 py-2.5">
              <span className="block text-xs text-[var(--ink-muted)]">Pemasukan siklus ini</span>
              <span className="tabular mt-0.5 block text-base font-bold text-[var(--sage)]">
                +{formatRupiahDiscreet(cycleIncome, hideBalances)}
              </span>
            </div>
            <div className="rounded-[var(--r-input)] bg-[var(--bg-canvas)] px-3 py-2.5">
              <span className="block text-xs text-[var(--ink-muted)]">
                Pengeluaran &amp; sedekah
              </span>
              <span className="tabular mt-0.5 block text-base font-bold text-[var(--danger)]">
                -{formatRupiahDiscreet(cycleOutflow, hideBalances)}
              </span>
            </div>
          </div>
        </PaperCard>

        <PaperCard>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display m-0 text-[1.08rem] font-semibold">Pos Anggaran</h2>
              <span className="text-xs text-[var(--ink-muted)]">{cycle.label}</span>
            </div>
            <Button variant="secondary" onClick={openBudgetModal}>
              <SlidersHorizontal size={16} aria-hidden="true" />
              <span>Atur Batas</span>
            </Button>
          </div>

          {budgetStatuses.length === 0 ? (
            <div className="rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-sm text-[var(--ink-muted)]">
              Belum ada batas anggaran yang dipasang. Tekan <strong>Atur Batas</strong> untuk
              memasang batas belanja dapur, transportasi, atau target sedekah bulan ini.
            </div>
          ) : (
            <div className="space-y-3">
              {budgetStatuses.map((b) => (
                <div key={b.category.id}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{b.category.name}</span>
                    <StatusTag tone={b.tone}>{b.statusLabel}</StatusTag>
                  </div>
                  <div className="tabular mt-0.5 flex justify-between text-xs text-[var(--ink-muted)]">
                    <span>Terpakai {formatRupiah(b.spent)}</span>
                    <span>Batas {formatRupiah(b.limit)}</span>
                  </div>
                  <div
                    className="mt-1.5 h-2 w-full overflow-hidden rounded bg-[var(--bg-subtle)]"
                    aria-hidden="true"
                  >
                    <div
                      className={[
                        'h-full rounded transition-all duration-200',
                        b.tone === 'over'
                          ? 'bg-[var(--danger)]'
                          : b.tone === 'warn'
                            ? 'bg-[var(--warning)]'
                            : 'bg-[var(--sage)]'
                      ].join(' ')}
                      style={{ width: `${Math.min(100, b.percent)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </PaperCard>
      </div>

      {/* Upcoming Bills if any */}
      {upcomingBills.length > 0 && (
        <PaperCard>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-display m-0 text-[1.08rem] font-semibold">
              Pengingat Tagihan Bulan Ini
            </h2>
            <span className="text-xs text-[var(--ink-muted)]">Belum dibayar</span>
          </div>
          <ul className="ruled-list">
            {upcomingBills.map((item) => (
              <li
                key={item.bill.id}
                className="ruled-item flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div>
                  <span className="block font-semibold">{item.bill.name}</span>
                  <span className="tabular text-xs text-[var(--ink-muted)]">
                    {formatRupiah(item.bill.amount)} &middot;{' '}
                    {item.isOverdue
                      ? `Lewat ${Math.abs(item.daysUntilDue)} hari`
                      : item.daysUntilDue === 0
                        ? 'Jatuh tempo hari ini'
                        : `${item.daysUntilDue} hari lagi (${formatDateShortIndo(item.dueDateKey)})`}
                  </span>
                </div>
                <Button variant="secondary" onClick={() => void handleMarkBillPaid(item.bill)}>
                  <CheckCircle size={17} aria-hidden="true" />
                  <span>Tandai Lunas</span>
                </Button>
              </li>
            ))}
          </ul>
        </PaperCard>
      )}

      {/* Recent Transactions */}
      <PaperCard>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display m-0 text-[1.08rem] font-semibold">
            Transaksi Terbaru di Siklus Ini
          </h2>
          <Button variant="ghost" onClick={onOpenAllTransactions}>
            Lihat semua
          </Button>
        </div>

        {recentTx.length === 0 ? (
          <EmptyState
            title="Belum ada transaksi di siklus ini"
            description="Mulai catat pengeluaran belanja harian, pemasukan nafkah/gaji, atau sedekah agar arus kas terlihat jernih."
            actionLabel="Catat Transaksi Pertama"
            onAction={() => openQuickAdd('transaksi', 'expense')}
            illustration={
              <EditorialIllustration
                src={assetUrl('illustrations/keuangan-amanah.webp')}
                alt="Ilustrasi anime buku kas, pena, timbangan mizan, dan amplop terakota"
                width={680}
                height={528}
              />
            }
          />
        ) : (
          <ul className="ruled-list">
            {recentTx.map((tx) => {
              const cat = catMap.get(tx.categoryId);
              const wallet = walletMap.get(tx.walletId);
              const isIncome = tx.type === 'income';
              return (
                <li
                  key={tx.id}
                  className="ruled-item flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <span className="block truncate font-medium">{tx.note}</span>
                    <span className="block text-xs text-[var(--ink-muted)]">
                      {cat?.name ?? 'Kategori'} &middot; {wallet?.name ?? 'Dompet'} &middot;{' '}
                      {formatDateShortIndo(tx.dateKey)}
                    </span>
                  </div>
                  <strong
                    className={[
                      'tabular shrink-0 text-sm',
                      isIncome ? 'text-[var(--sage)]' : 'text-[var(--danger)]'
                    ].join(' ')}
                  >
                    {isIncome ? '+' : '-'}
                    {formatRupiah(tx.amount)}
                  </strong>
                </li>
              );
            })}
          </ul>
        )}
      </PaperCard>

      {/* Budget Setup Modal */}
      <ModalSheet
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        title="Atur Batas Anggaran per Pos"
      >
        <p className="mt-0 text-sm text-[var(--ink-muted)]">
          Kosongkan atau isi 0 untuk pos yang tidak ingin diberi batas anggaran.
        </p>
        <form onSubmit={handleSaveBudgets}>
          {expenseCategories.map((c) => (
            <FormField
              key={c.id}
              id={`budget-limit-${c.id}`}
              label={`${c.name} (${c.scope === 'rumah_tangga' ? 'Rumah Tangga' : c.scope === 'ibadah' ? 'Ibadah' : 'Pribadi'})`}
            >
              <input
                id={`budget-limit-${c.id}`}
                type="number"
                inputMode="numeric"
                min="0"
                step="50000"
                className={INPUT_CLASS}
                value={draftLimits[c.id] ?? ''}
                onChange={(e) =>
                  setDraftLimits((prev) => ({ ...prev, [c.id]: e.target.value }))
                }
                placeholder="Contoh: 2500000"
              />
            </FormField>
          ))}
          <Button type="submit" fullWidth>
            Simpan Batas Anggaran
          </Button>
        </form>
      </ModalSheet>
    </div>
  );
}
