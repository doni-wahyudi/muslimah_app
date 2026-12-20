import { useState, type FormEvent } from 'react';
import { BookmarkSimple, Plus, Trash } from '@phosphor-icons/react';
import { db } from '@/db/db';
import type {
  FinanceCategory,
  QuickTemplate,
  Transaction,
  TransactionType,
  Wallet
} from '@/db/types';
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

interface TransaksiTabProps {
  cycleTransactions: Transaction[];
  categories: FinanceCategory[];
  wallets: Wallet[];
  templates: QuickTemplate[];
}

export function TransaksiTab({
  cycleTransactions,
  categories,
  wallets,
  templates
}: TransaksiTabProps) {
  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const pushToast = useUiStore((s) => s.pushToast);

  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all');
  const [templateModalOpen, setTemplateModalOpen] = useState(false);

  // Template form
  const [tplName, setTplName] = useState('');
  const [tplType, setTplType] = useState<TransactionType>('expense');
  const [tplAmount, setTplAmount] = useState('');
  const [tplCategoryId, setTplCategoryId] = useState(categories.find((c) => c.type === 'expense')?.id ?? '');
  const [tplWalletId, setTplWalletId] = useState(wallets[0]?.id ?? '');
  const [tplError, setTplError] = useState<string | null>(null);

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const walletMap = new Map(wallets.map((w) => [w.id, w]));

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = cycleTransactions
    .filter((tx) => {
      const matchType = filterType === 'all' || tx.type === filterType;
      if (!matchType) return false;
      if (!normalizedQuery) return true;
      const catName = catMap.get(tx.categoryId)?.name.toLowerCase() ?? '';
      const walletName = walletMap.get(tx.walletId)?.name.toLowerCase() ?? '';
      const tagsMatch = tx.tags.some((tag) => tag.toLowerCase().includes(normalizedQuery));
      return (
        tx.note.toLowerCase().includes(normalizedQuery) ||
        catName.includes(normalizedQuery) ||
        walletName.includes(normalizedQuery) ||
        tagsMatch
      );
    })
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey) || b.createdAt - a.createdAt);

  const handleDeleteTx = async (tx: Transaction) => {
    await db.transactions.update(tx.id, {
      deletedAt: Date.now(),
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
    pushToast(`Transaksi "${tx.note}" dihapus.`);
  };

  const handleApplyTemplate = async (tpl: QuickTemplate) => {
    const now = Date.now();
    await db.transaction('rw', db.transactions, db.quickTemplates, async () => {
      await db.transactions.add({
        id: createId(),
        type: tpl.type,
        amount: tpl.amount,
        categoryId: tpl.categoryId,
        walletId: tpl.walletId,
        dateKey: toDateKey(),
        note: tpl.note || tpl.name,
        tags: ['template'],
        splitGroupId: null,
        recurringRuleId: null,
        debtId: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });
      await db.quickTemplates.update(tpl.id, {
        usageCount: tpl.usageCount + 1,
        updatedAt: now,
        syncStatus: 'pending'
      });
    });
    pushToast(`Template "${tpl.name}" (${formatRupiah(tpl.amount)}) dicatat.`, 'success');
  };

  const handleCreateTemplate = async (e: FormEvent) => {
    e.preventDefault();
    const amountNum = Number(tplAmount);
    if (!tplName.trim() || !amountNum || amountNum <= 0) {
      setTplError('Mohon isi nama template dan nominal lebih dari Rp 0.');
      return;
    }
    const now = Date.now();
    await db.quickTemplates.add({
      id: createId(),
      name: tplName.trim(),
      type: tplType,
      amount: Math.round(amountNum),
      categoryId: tplCategoryId || categories[0]?.id || '',
      walletId: tplWalletId || wallets[0]?.id || '',
      note: tplName.trim(),
      usageCount: 0,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setTplName('');
    setTplAmount('');
    setTplError(null);
    setTemplateModalOpen(false);
    pushToast('Template catat cepat disimpan.', 'success');
  };

  const handleDeleteTemplate = async (id: string) => {
    await db.quickTemplates.update(id, {
      deletedAt: Date.now(),
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
  };

  return (
    <div className="space-y-4">
      {/* Quick Templates */}
      <PaperCard>
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display m-0 text-[1.02rem] font-semibold">Template Catat Cepat</h2>
            <span className="text-xs text-[var(--ink-muted)]">
              Satu ketuk untuk pengeluaran rutin seperti sedekah subuh atau uang jajan
            </span>
          </div>
          <Button variant="secondary" onClick={() => setTemplateModalOpen(true)}>
            <Plus size={16} aria-hidden="true" />
            <span>Buat Template</span>
          </Button>
        </div>

        {templates.length === 0 ? (
          <p className="m-0 text-sm text-[var(--ink-muted)]">
            Belum ada template. Simpan transaksi yang sering berulang agar pencatatan lebih cepat.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="inline-flex items-center overflow-hidden rounded-[var(--r-input)] border border-[var(--border-control)] bg-[var(--bg-canvas)]"
              >
                <button
                  type="button"
                  onClick={() => void handleApplyTemplate(tpl)}
                  className="inline-flex min-h-[44px] items-center gap-2 border-0 bg-transparent px-3 py-1.5 text-sm font-semibold hover:bg-[var(--accent-soft)]"
                >
                  <BookmarkSimple size={16} aria-hidden="true" />
                  <span>{tpl.name}</span>
                  <span className="tabular text-xs text-[var(--ink-muted)]">
                    {formatRupiah(tpl.amount)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteTemplate(tpl.id)}
                  aria-label={`Hapus template ${tpl.name}`}
                  className="inline-flex min-h-[44px] min-w-[38px] items-center justify-center border-0 border-l border-[var(--border-hairline)] bg-transparent text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                >
                  <Trash size={15} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </PaperCard>

      {/* Search & Filter + Ledger List */}
      <PaperCard>
        <FormField id="tx-search" label="Cari catatan, kategori, dompet, atau label">
          <input
            id="tx-search"
            type="search"
            className={INPUT_CLASS}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Contoh: sayur, sedekah, listrik, #split"
          />
        </FormField>

        <div
          role="group"
          aria-label="Filter jenis transaksi"
          className="mb-3 flex gap-2 overflow-x-auto pb-1"
        >
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'expense', label: 'Pengeluaran' },
              { id: 'income', label: 'Pemasukan' },
              { id: 'sedekah', label: 'Sedekah & Infaq' }
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filterType === f.id}
              onClick={() => setFilterType(f.id)}
              className={[
                'min-h-[44px] shrink-0 rounded-[var(--r-input)] border px-3.5 py-2 text-sm font-semibold',
                filterType === f.id
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]'
              ].join(' ')}
            >
              {f.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="Tidak ada transaksi yang cocok"
            description={
              query || filterType !== 'all'
                ? 'Coba ubah kata kunci pencarian atau pilih filter Semua.'
                : 'Belum ada transaksi yang dicatat pada siklus ini.'
            }
            actionLabel="Catat Transaksi"
            onAction={() => openQuickAdd('transaksi', 'expense')}
          />
        ) : (
          <ul className="ruled-list">
            {filtered.map((tx) => {
              const cat = catMap.get(tx.categoryId);
              const wallet = walletMap.get(tx.walletId);
              const isIncome = tx.type === 'income';
              const scopeLabel =
                cat?.scope === 'ibadah'
                  ? 'Ibadah'
                  : cat?.scope === 'pribadi'
                    ? 'Pribadi'
                    : 'Rumah Tangga';

              return (
                <li
                  key={tx.id}
                  className="ruled-item flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{tx.note}</span>
                      {tx.type === 'sedekah' && (
                        <StatusTag tone="safe" showIcon={false}>
                          Sedekah
                        </StatusTag>
                      )}
                      {tx.splitGroupId && (
                        <StatusTag tone="soon" showIcon={false}>
                          Split
                        </StatusTag>
                      )}
                    </div>
                    <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                      {cat?.name ?? 'Kategori'} ({scopeLabel}) &middot; {wallet?.name ?? 'Dompet'}{' '}
                      &middot; {formatDateShortIndo(tx.dateKey)}
                      {tx.tags.length > 0 ? ` \u00B7 #${tx.tags.join(' #')}` : ''}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <strong
                      className={[
                        'tabular text-sm',
                        isIncome ? 'text-[var(--sage)]' : 'text-[var(--danger)]'
                      ].join(' ')}
                    >
                      {isIncome ? '+' : '-'}
                      {formatRupiah(tx.amount)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => void handleDeleteTx(tx)}
                      aria-label={`Hapus transaksi ${tx.note}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-transparent text-[var(--ink-muted)] hover:border-[var(--danger)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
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

      {/* Create Template Modal */}
      <ModalSheet
        open={templateModalOpen}
        onClose={() => setTemplateModalOpen(false)}
        title="Buat Template Catat Cepat"
      >
        <form onSubmit={handleCreateTemplate} noValidate>
          <FormField id="tpl-name" label="Nama template" error={tplError}>
            <input
              id="tpl-name"
              type="text"
              className={INPUT_CLASS}
              value={tplName}
              onChange={(e) => setTplName(e.target.value)}
              placeholder="Contoh: Sedekah subuh harian"
            />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="tpl-type" label="Jenis">
              <select
                id="tpl-type"
                className={INPUT_CLASS}
                value={tplType}
                onChange={(e) => setTplType(e.target.value as TransactionType)}
              >
                <option value="expense">Pengeluaran</option>
                <option value="sedekah">Sedekah &amp; Infaq</option>
                <option value="income">Pemasukan</option>
              </select>
            </FormField>
            <FormField id="tpl-amount" label="Nominal (Rp)">
              <input
                id="tpl-amount"
                type="number"
                inputMode="numeric"
                min="1"
                className={INPUT_CLASS}
                value={tplAmount}
                onChange={(e) => setTplAmount(e.target.value)}
                placeholder="20000"
              />
            </FormField>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="tpl-cat" label="Kategori">
              <select
                id="tpl-cat"
                className={INPUT_CLASS}
                value={tplCategoryId}
                onChange={(e) => setTplCategoryId(e.target.value)}
              >
                {categories
                  .filter((c) => (tplType === 'income' ? c.type === 'income' : c.type === 'expense'))
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </FormField>
            <FormField id="tpl-wallet" label="Dompet">
              <select
                id="tpl-wallet"
                className={INPUT_CLASS}
                value={tplWalletId}
                onChange={(e) => setTplWalletId(e.target.value)}
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <Button type="submit" fullWidth>
            Simpan Template
          </Button>
        </form>
      </ModalSheet>
    </div>
  );
}
