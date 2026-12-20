import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowsClockwise, Plus, Trash, Wallet } from '@phosphor-icons/react';
import { db } from '@/db/db';
import type { PantryItem } from '@/db/types';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { AnimatedCheck } from '@/components/ui/AnimatedCheck';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { EmptyState, LoadingSkeleton } from '@/components/ui/StateViews';
import { useUiStore } from '@/stores/useUiStore';
import { createId } from '@/utils/id';
import { formatRupiah } from '@/utils/currency';
import { toDateKey } from '@/utils/date';
import { computeMissingShoppingCandidates } from './mealPlanUtils';

interface ShoppingListTabProps {
  pantryItems: PantryItem[];
}

export function ShoppingListTab({ pantryItems }: ShoppingListTabProps) {
  const pushToast = useUiStore((s) => s.pushToast);
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [estPrice, setEstPrice] = useState('');
  const [error, setError] = useState<string | null>(null);

  const shoppingItems = useLiveQuery(() =>
    db.shoppingItems.filter((s) => s.deletedAt === null).toArray()
  );
  const mealPlans = useLiveQuery(() =>
    db.mealPlans.filter((m) => m.deletedAt === null).toArray()
  );

  if (shoppingItems === undefined || mealPlans === undefined) {
    return <LoadingSkeleton label="Memuat daftar belanja dapur..." />;
  }

  const sorted = [...shoppingItems].sort(
    (a, b) => Number(a.checked) - Number(b.checked) || b.createdAt - a.createdAt
  );
  const totalEstimated = sorted.reduce((sum, s) => sum + s.estimatedPrice, 0);
  const checkedItems = sorted.filter((s) => s.checked);
  const checkedTotal = checkedItems.reduce((sum, s) => sum + s.estimatedPrice, 0);

  const handleAddItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Tuliskan nama barang belanjaan.');
      return;
    }
    const now = Date.now();
    await db.shoppingItems.add({
      id: createId(),
      name: name.trim(),
      quantityLabel: qty.trim() || '1 unit',
      estimatedPrice: Math.max(0, Math.round(Number(estPrice) || 0)),
      checked: false,
      source: 'manual',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setName('');
    setQty('');
    setEstPrice('');
    setError(null);
  };

  const handleSyncFromMealPlanAndPantry = async () => {
    const candidates = computeMissingShoppingCandidates(mealPlans, pantryItems, shoppingItems);
    if (candidates.length === 0) {
      pushToast('Semua bahan menu sudah tersedia di Stok Kulkas atau sudah ada di daftar.');
      return;
    }
    const now = Date.now();
    await db.shoppingItems.bulkAdd(
      candidates.map((c) => ({
        id: createId(),
        name: c.name,
        quantityLabel: 'Secukupnya',
        estimatedPrice: 0,
        checked: false,
        source: c.source,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local' as const
      }))
    );
    pushToast(`${candidates.length} bahan otomatis ditambahkan ke Daftar Belanja.`, 'success');
  };

  const handleRecordCheckedToFinance = async () => {
    if (checkedItems.length === 0) return;
    if (checkedTotal <= 0) {
      pushToast('Isi perkiraan harga pada item yang dibeli agar bisa dicatat ke Keuangan.', 'danger');
      return;
    }

    const categories = await db.categories.filter((c) => c.deletedAt === null).toArray();
    const wallets = await db.wallets.filter((w) => w.deletedAt === null).sortBy('orderIndex');
    const dapurCat =
      categories.find((c) => c.name.toLowerCase().includes('dapur')) ??
      categories.find((c) => c.type === 'expense');

    if (!dapurCat || wallets.length === 0) return;

    const now = Date.now();
    const summaryNames = checkedItems
      .slice(0, 3)
      .map((i) => i.name)
      .join(', ');
    const note =
      checkedItems.length > 3
        ? `Belanja dapur: ${summaryNames} (+${checkedItems.length - 3} item)`
        : `Belanja dapur: ${summaryNames}`;

    await db.transaction('rw', db.transactions, db.shoppingItems, async () => {
      await db.transactions.add({
        id: createId(),
        type: 'expense',
        amount: checkedTotal,
        categoryId: dapurCat.id,
        walletId: wallets[0].id,
        dateKey: toDateKey(),
        note,
        tags: ['dapur', 'belanja'],
        splitGroupId: null,
        recurringRuleId: null,
        debtId: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });

      for (const item of checkedItems) {
        await db.shoppingItems.update(item.id, {
          deletedAt: now,
          updatedAt: now,
          syncStatus: 'pending'
        });
      }
    });

    pushToast(
      `Total ${formatRupiah(checkedTotal)} dicatat ke pos Belanja Dapur dan daftar dibersihkan.`,
      'success'
    );
  };

  return (
    <div className="safa-page-enter space-y-4">
      <PaperCard>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display m-0 text-[1.08rem] font-semibold">
              Daftar Belanja Dapur
            </h2>
            <span className="tabular text-xs text-[var(--ink-muted)]">
              Perkiraan total: {formatRupiah(totalEstimated)}
            </span>
          </div>
          <Button variant="secondary" onClick={() => void handleSyncFromMealPlanAndPantry()}>
            <ArrowsClockwise size={17} aria-hidden="true" />
            <span>Tarik dari Menu &amp; Stok Habis</span>
          </Button>
        </div>

        <form onSubmit={handleAddItem} noValidate className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-[1.4fr_0.9fr_0.9fr_auto] sm:items-end">
          <FormField id="shop-name" label="Nama bahan / barang" error={error}>
            <input
              id="shop-name"
              type="text"
              className={INPUT_CLASS}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Bawang merah"
            />
          </FormField>
          <FormField id="shop-qty" label="Jumlah">
            <input
              id="shop-qty"
              type="text"
              className={INPUT_CLASS}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder="500 gr"
            />
          </FormField>
          <FormField id="shop-est" label="Perkiraan (Rp)">
            <input
              id="shop-est"
              type="number"
              inputMode="numeric"
              min="0"
              className={INPUT_CLASS}
              value={estPrice}
              onChange={(e) => setEstPrice(e.target.value)}
              placeholder="25000"
            />
          </FormField>
          <div className="mb-3.5">
            <Button type="submit">
              <Plus size={17} aria-hidden="true" />
              <span>Tambah</span>
            </Button>
          </div>
        </form>

        {sorted.length === 0 ? (
          <EmptyState
            title="Daftar belanja masih kosong"
            description="Tambahkan barang belanjaan secara manual, atau tekan Tarik dari Menu & Stok Habis untuk membuatnya otomatis."
          />
        ) : (
          <>
            <ul className="ruled-list">
              {sorted.map((item) => (
                <li
                  key={item.id}
                  className="ruled-item flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <label
                    htmlFor={`shop-${item.id}`}
                    className="flex min-h-[44px] min-w-0 flex-1 items-start gap-3 py-1"
                  >
                    <AnimatedCheck
                      id={`shop-${item.id}`}
                      checked={item.checked}
                      onChange={(next) =>
                        void db.shoppingItems.update(item.id, {
                          checked: next,
                          updatedAt: Date.now()
                        })
                      }
                    />
                    <span className="min-w-0 flex-1">
                      <span
                        className={[
                          'block font-medium',
                          item.checked ? 'text-[var(--ink-muted)] line-through' : ''
                        ].join(' ')}
                      >
                        {item.name}
                      </span>
                      <span className="tabular block text-xs text-[var(--ink-muted)]">
                        {item.quantityLabel}
                        {item.estimatedPrice > 0 ? ` \u00B7 ${formatRupiah(item.estimatedPrice)}` : ''}
                      </span>
                    </span>
                  </label>

                  <div className="flex items-center gap-1.5">
                    {item.source !== 'manual' && (
                      <StatusTag tone="safe" showIcon={false}>
                        {item.source === 'meal_plan' ? 'Dari Menu' : 'Stok Habis'}
                      </StatusTag>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        void db.shoppingItems.update(item.id, {
                          deletedAt: Date.now(),
                          updatedAt: Date.now()
                        })
                      }
                      aria-label={`Hapus ${item.name} dari daftar belanja`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                    >
                      <Trash size={16} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            {checkedItems.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                <span className="tabular text-sm text-[var(--ink-muted)]">
                  Tercentang {checkedItems.length} item ({formatRupiah(checkedTotal)})
                </span>
                <Button variant="primary" onClick={() => void handleRecordCheckedToFinance()}>
                  <Wallet size={17} aria-hidden="true" />
                  <span>Catat ke Pos Belanja Dapur</span>
                </Button>
              </div>
            )}
          </>
        )}
      </PaperCard>
    </div>
  );
}
