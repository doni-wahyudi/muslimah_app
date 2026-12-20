import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, ShoppingBag, Trash } from '@phosphor-icons/react';
import { PantryJarIcon } from '@/components/icons/SafaIcons';
import { EditorialIllustration } from '@/components/ui/EditorialIllustration';
import { db } from '@/db/db';
import {
  PANTRY_CATEGORIES,
  QUANTITY_FRACTIONS,
  STORAGE_LOCATIONS,
  type PantryCategory,
  type PantryItem,
  type QuantityFraction,
  type StorageLocation
} from '@/db/types';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { ModalSheet } from '@/components/ui/ModalSheet';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { EmptyState, LoadingSkeleton } from '@/components/ui/StateViews';
import { useUiStore } from '@/stores/useUiStore';
import { createId } from '@/utils/id';
import { assetUrl } from '@/utils/asset';
import { formatDateShortIndo, toDateKey } from '@/utils/date';
import { getPantryFreshness, getUrgentPantryItems } from './pantryUtils';
import { MealPlanTab } from './MealPlanTab';
import { ShoppingListTab } from './ShoppingListTab';

type DapurTab = 'stok' | 'menu' | 'belanja';

export function PantryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: DapurTab =
    rawTab === 'menu' || rawTab === 'belanja' ? rawTab : 'stok';

  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const pushToast = useUiStore((s) => s.pushToast);

  const todayKey = toDateKey();
  const [locationFilter, setLocationFilter] = useState<'Semua' | StorageLocation>('Semua');
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<PantryCategory>('Sayuran');
  const [storageLocation, setStorageLocation] = useState<StorageLocation>('Kulkas Bawah');
  const [quantityLabel, setQuantityLabel] = useState('');
  const [expiredDate, setExpiredDate] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const items = useLiveQuery(() =>
    db.pantryItems.filter((i) => i.deletedAt === null).toArray()
  );

  if (items === undefined) {
    return <LoadingSkeleton label="Memuat catatan stok dapur dan kulkas..." />;
  }

  const urgentItems = getUrgentPantryItems(items, todayKey);
  const q = search.trim().toLowerCase();

  const filtered = items
    .filter((item) => {
      if (locationFilter !== 'Semua' && item.storageLocation !== locationFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.storageLocation.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const fa = getPantryFreshness(a.expiredDate, todayKey).daysLeft ?? 9999;
      const fb = getPantryFreshness(b.expiredDate, todayKey).daysLeft ?? 9999;
      return fa - fb;
    });

  const handleAddItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Tuliskan nama bahan makanan atau bumbu.');
      return;
    }
    const now = Date.now();
    await db.pantryItems.add({
      id: createId(),
      name: name.trim(),
      category,
      storageLocation,
      quantityLabel: quantityLabel.trim() || '1 porsi',
      fraction: 'full',
      purchaseDate: todayKey,
      expiredDate: expiredDate || null,
      notes: notes.trim() || null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setName('');
    setQuantityLabel('');
    setExpiredDate('');
    setNotes('');
    setFormError(null);
    setAddOpen(false);
    pushToast('Stok dapur baru berhasil ditambahkan.', 'success');
  };

  const handleSetFraction = async (item: PantryItem, fraction: QuantityFraction) => {
    await db.pantryItems.update(item.id, {
      fraction,
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
  };

  const handleDelete = async (item: PantryItem) => {
    await db.pantryItems.update(item.id, {
      deletedAt: Date.now(),
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
    pushToast(`"${item.name}" dihapus dari catatan dapur.`);
  };

  const handleRecordShopping = (item: PantryItem) => {
    openQuickAdd('transaksi', 'expense', {
      note: `Belanja stok dapur: ${item.name}`,
      categoryNameHint: 'Belanja Dapur'
    });
  };

  return (
    <div className="safa-page-enter space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="safa-h1 inline-flex items-center gap-2">
            <PantryJarIcon size={26} className="text-[var(--sage)]" />
            <span>Stok Dapur &amp; Kulkas</span>
          </h1>
          <p className="mb-0 mt-1 text-[0.84rem] text-[var(--ink-muted)]">
            Pantau kesegaran bahan, susun menu masakan sepekan, dan buat daftar belanja otomatis
          </p>
        </div>

        {activeTab === 'stok' && (
          <Button variant="primary" onClick={() => setAddOpen(true)}>
            <Plus size={18} weight="bold" aria-hidden="true" />
            <span>Tambah Bahan</span>
          </Button>
        )}
      </div>

      {/* Tablet-only subtabs (Mobile uses BottomNav; Desktop lg+ uses SideNav) */}
      <div role="tablist" aria-label="Bagian modul Dapur" className="hidden gap-2 sm:flex lg:hidden">
        {(
          [
            { id: 'stok', label: 'Stok Kulkas' },
            { id: 'menu', label: 'Menu Sepekan' },
            { id: 'belanja', label: 'Daftar Belanja' }
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            onClick={() => setSearchParams(t.id === 'stok' ? {} : { tab: t.id })}
            className={[
              'min-h-[44px] rounded-[var(--r-input)] border px-3.5 py-2 text-sm font-semibold',
              activeTab === t.id
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
            ].join(' ')}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'menu' && <MealPlanTab pantryItems={items} />}
      {activeTab === 'belanja' && <ShoppingListTab pantryItems={items} />}

      {activeTab === 'stok' && (
        <>
          {urgentItems.length > 0 && (
            <div
              role="status"
              className="rounded-[var(--r-btn)] border border-[var(--warning)] bg-[var(--warning-soft)] px-4 py-3 text-sm text-[var(--ink-primary)]"
            >
              <strong className="text-[var(--warning)]">
                {urgentItems.length} bahan perlu segera diolah atau diperiksa:
              </strong>{' '}
              {urgentItems
                .slice(0, 4)
                .map((u) => `${u.item.name} (${u.freshness.label})`)
                .join(', ')}
            </div>
          )}

          <PaperCard>
            <FormField id="pantry-search" label="Cari nama bahan atau kategori">
              <input
                id="pantry-search"
                type="search"
                className={INPUT_CLASS}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Contoh: tahu, bayam, daging, santan"
              />
            </FormField>

            <div
              role="group"
              aria-label="Filter lokasi penyimpanan"
              className="mb-4 flex gap-2 overflow-x-auto pb-1"
            >
              {(['Semua', ...STORAGE_LOCATIONS] as const).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  aria-pressed={locationFilter === loc}
                  onClick={() => setLocationFilter(loc)}
                  className={[
                    'min-h-[44px] shrink-0 rounded-[var(--r-input)] border px-3.5 py-2 text-sm font-semibold',
                    locationFilter === loc
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                  ].join(' ')}
                >
                  {loc}
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                title="Belum ada bahan tercatat di sini"
                description="Catat bahan di kulkas atau lemari dapur beserta perkiraan tanggal habisnya agar belanja lebih hemat dan terhindar dari mubazir."
                actionLabel="Tambah Bahan Pertama"
                onAction={() => setAddOpen(true)}
                illustration={
                  <EditorialIllustration
                    src={assetUrl('illustrations/dapur-pantry.webp')}
                    alt="Ilustrasi anime keranjang rotan berisi sayuran segar, wortel, tomat, dan toples bumbu"
                    width={680}
                    height={507}
                  />
                }
              />
            ) : (
              <ul className="ruled-list">
                {filtered.map((item) => {
                  const freshness = getPantryFreshness(item.expiredDate, todayKey);
                  return (
                    <li key={item.id} className="ruled-item py-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold">{item.name}</span>
                            <StatusTag tone={freshness.tone}>{freshness.label}</StatusTag>
                            {item.fraction === 'empty' && (
                              <StatusTag tone="over" showIcon={false}>
                                Habis
                              </StatusTag>
                            )}
                          </div>
                          <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                            {item.storageLocation} &middot; {item.category} &middot;{' '}
                            {item.quantityLabel}
                            {item.expiredDate
                              ? ` \u00B7 Baik s.d. ${formatDateShortIndo(item.expiredDate)}`
                              : ''}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Button variant="secondary" onClick={() => handleRecordShopping(item)}>
                            <ShoppingBag size={16} aria-hidden="true" />
                            <span>Catat Belanja</span>
                          </Button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(item)}
                            aria-label={`Hapus ${item.name} dari stok dapur`}
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                          >
                            <Trash size={17} aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div
                        role="group"
                        aria-label={`Sisa stok ${item.name}`}
                        className="mt-2.5 flex flex-wrap gap-1.5"
                      >
                        {QUANTITY_FRACTIONS.map((f) => {
                          const active = item.fraction === f.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => void handleSetFraction(item, f.id)}
                              className={[
                                'min-h-[36px] rounded-[var(--r-tag)] border px-2.5 py-1 text-xs font-semibold',
                                active
                                  ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage)]'
                                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-muted)] hover:border-[var(--border-control)]'
                              ].join(' ')}
                            >
                              {f.label}
                            </button>
                          );
                        })}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </PaperCard>
        </>
      )}

      <ModalSheet open={addOpen} onClose={() => setAddOpen(false)} title="Tambah Stok Dapur">
        <form onSubmit={handleAddItem} noValidate>
          <FormField id="pantry-name" label="Nama bahan makanan / bumbu" error={formError}>
            <input
              id="pantry-name"
              type="text"
              className={INPUT_CLASS}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Tahu putih, Bayam organik, Dada ayam"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="pantry-loc" label="Lokasi penyimpanan">
              <select
                id="pantry-loc"
                className={INPUT_CLASS}
                value={storageLocation}
                onChange={(e) => setStorageLocation(e.target.value as StorageLocation)}
              >
                {STORAGE_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="pantry-cat" label="Kategori">
              <select
                id="pantry-cat"
                className={INPUT_CLASS}
                value={category}
                onChange={(e) => setCategory(e.target.value as PantryCategory)}
              >
                {PANTRY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="pantry-qty" label="Jumlah / satuan">
              <input
                id="pantry-qty"
                type="text"
                className={INPUT_CLASS}
                value={quantityLabel}
                onChange={(e) => setQuantityLabel(e.target.value)}
                placeholder="Contoh: 500 gram / 2 ikat"
              />
            </FormField>
            <FormField id="pantry-exp" label="Perkiraan baik sebelum (opsional)">
              <input
                id="pantry-exp"
                type="date"
                className={INPUT_CLASS}
                value={expiredDate}
                onChange={(e) => setExpiredDate(e.target.value)}
              />
            </FormField>
          </div>

          <FormField id="pantry-note" label="Catatan (opsional)">
            <input
              id="pantry-note"
              type="text"
              className={INPUT_CLASS}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Untuk tumis makan malam besok"
            />
          </FormField>

          <Button type="submit" fullWidth>
            Simpan ke Stok Dapur
          </Button>
        </form>
      </ModalSheet>
    </div>
  );
}
