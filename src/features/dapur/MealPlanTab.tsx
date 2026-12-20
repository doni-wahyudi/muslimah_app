import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CaretLeft, CaretRight, Plus, Trash } from '@phosphor-icons/react';
import { db } from '@/db/db';
import type { MealSlot, PantryItem } from '@/db/types';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { ModalSheet } from '@/components/ui/ModalSheet';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { EmptyState, LoadingSkeleton } from '@/components/ui/StateViews';
import { useUiStore } from '@/stores/useUiStore';
import { createId } from '@/utils/id';
import { addDaysToKey, formatDateShortIndo, getWeekDates, toDateKey } from '@/utils/date';
import { getUrgentPantryItems } from './pantryUtils';

const MEAL_SLOTS: Array<{ id: MealSlot; label: string }> = [
  { id: 'pagi', label: 'Sarapan' },
  { id: 'siang', label: 'Makan Siang' },
  { id: 'malam', label: 'Makan Malam' },
  { id: 'bekal', label: 'Bekal' }
];

interface MealPlanTabProps {
  pantryItems: PantryItem[];
}

export function MealPlanTab({ pantryItems }: MealPlanTabProps) {
  const pushToast = useUiStore((s) => s.pushToast);
  const todayKey = toDateKey();
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [addOpen, setAddOpen] = useState(false);

  // Form state
  const [slot, setSlot] = useState<MealSlot>('siang');
  const [dishName, setDishName] = useState('');
  const [ingredientsRaw, setIngredientsRaw] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const weekDays = getWeekDates(selectedDateKey);
  const weekStart = weekDays[0].dateKey;
  const weekEnd = weekDays[6].dateKey;

  const weekMeals = useLiveQuery(
    () =>
      db.mealPlans
        .where('dateKey')
        .between(weekStart, weekEnd, true, true)
        .filter((m) => m.deletedAt === null)
        .toArray(),
    [weekStart, weekEnd]
  );

  if (weekMeals === undefined) {
    return <LoadingSkeleton label="Memuat rencana menu masakan sepekan..." />;
  }

  const urgentPantry = getUrgentPantryItems(pantryItems, todayKey);
  const dayMeals = weekMeals.filter((m) => m.dateKey === selectedDateKey);

  const handleAddMeal = async (e: FormEvent) => {
    e.preventDefault();
    if (!dishName.trim()) {
      setError('Tuliskan nama masakan atau menu.');
      return;
    }
    const ingredients = ingredientsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const now = Date.now();
    await db.mealPlans.add({
      id: createId(),
      dateKey: selectedDateKey,
      slot,
      dishName: dishName.trim(),
      ingredients,
      notes: notes.trim() || null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setDishName('');
    setIngredientsRaw('');
    setNotes('');
    setError(null);
    setAddOpen(false);
    pushToast('Menu masakan berhasil dijadwalkan.', 'success');
  };

  return (
    <div className="safa-page-enter space-y-4">
      {urgentPantry.length > 0 && (
        <div
          role="status"
          className="rounded-[var(--r-btn)] border border-[var(--warning)] bg-[var(--warning-soft)] px-4 py-3 text-sm text-[var(--ink-primary)]"
        >
          <strong className="text-[var(--warning)]">Prioritaskan olah bahan ini dulu:</strong>{' '}
          {urgentPantry
            .slice(0, 4)
            .map((u) => `${u.item.name} (${u.freshness.label})`)
            .join(', ')}
        </div>
      )}

      <PaperCard>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display m-0 text-[1.08rem] font-semibold">
              Menu {formatDateShortIndo(weekStart)} s.d. {formatDateShortIndo(weekEnd)}
            </h2>
            <span className="text-xs text-[var(--ink-muted)]">
              Rencanakan masakan sepekan agar pagi lebih tenang dan belanja hemat
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDateKey(addDaysToKey(selectedDateKey, -7))}
              aria-label="Pekan sebelumnya"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--border-control)] bg-[var(--bg-surface)]"
            >
              <CaretLeft size={18} aria-hidden="true" />
            </button>
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <Plus size={16} aria-hidden="true" />
              <span>Tambah Menu</span>
            </Button>
            <button
              type="button"
              onClick={() => setSelectedDateKey(addDaysToKey(selectedDateKey, 7))}
              aria-label="Pekan berikutnya"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--border-control)] bg-[var(--bg-surface)]"
            >
              <CaretRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 7-day selector */}
        <div
          role="group"
          aria-label="Pilih hari menu masakan"
          className="mb-4 grid grid-cols-7 gap-1.5"
        >
          {weekDays.map((day) => {
            const isSelected = day.dateKey === selectedDateKey;
            const count = weekMeals.filter((m) => m.dateKey === day.dateKey).length;
            return (
              <button
                key={day.dateKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedDateKey(day.dateKey)}
                className={[
                  'flex min-h-[56px] flex-col items-center justify-center rounded-[var(--r-input)] border px-1 py-1.5 text-xs font-semibold',
                  isSelected
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                    : day.isToday
                      ? 'border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--ink-primary)]'
                      : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                ].join(' ')}
              >
                <span>{day.dayShort}</span>
                <span className="tabular text-sm">{day.dayNumber}</span>
                <span className="tabular text-[0.68rem] opacity-80">
                  {count > 0 ? `${count} menu` : '-'}
                </span>
              </button>
            );
          })}
        </div>

        {dayMeals.length === 0 ? (
          <EmptyState
            title={`Belum ada rencana menu untuk ${formatDateShortIndo(selectedDateKey)}`}
            description="Tambahkan menu sarapan, makan siang, makan malam, atau bekal beserta daftar bahannya."
            actionLabel="Tambah Menu Hari Ini"
            onAction={() => setAddOpen(true)}
          />
        ) : (
          <ul className="ruled-list">
            {dayMeals.map((meal) => (
              <li
                key={meal.id}
                className="ruled-item flex flex-wrap items-start justify-between gap-2 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusTag tone="safe" showIcon={false}>
                      {MEAL_SLOTS.find((s) => s.id === meal.slot)?.label ?? meal.slot}
                    </StatusTag>
                    <span className="font-semibold">{meal.dishName}</span>
                  </div>
                  {meal.ingredients.length > 0 && (
                    <span className="mt-1 block text-xs text-[var(--ink-muted)]">
                      Bahan: {meal.ingredients.join(', ')}
                    </span>
                  )}
                  {meal.notes && (
                    <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                      {meal.notes}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void db.mealPlans.update(meal.id, {
                      deletedAt: Date.now(),
                      updatedAt: Date.now()
                    })
                  }
                  aria-label={`Hapus menu ${meal.dishName}`}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                >
                  <Trash size={17} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </PaperCard>

      <ModalSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={`Tambah Menu (${formatDateShortIndo(selectedDateKey)})`}
      >
        <form onSubmit={handleAddMeal} noValidate>
          <FormField id="mp-slot" label="Waktu makan">
            <select
              id="mp-slot"
              className={INPUT_CLASS}
              value={slot}
              onChange={(e) => setSlot(e.target.value as MealSlot)}
            >
              {MEAL_SLOTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="mp-dish" label="Nama masakan" error={error}>
            <input
              id="mp-dish"
              type="text"
              className={INPUT_CLASS}
              value={dishName}
              onChange={(e) => setDishName(e.target.value)}
              placeholder="Contoh: Sayur bayam bening & tempe goreng"
            />
          </FormField>
          <FormField
            id="mp-ing"
            label="Bahan utama (pisahkan dengan koma)"
            hint="Bahan yang belum tersedia di Stok Kulkas bisa ditarik otomatis ke Daftar Belanja."
          >
            <input
              id="mp-ing"
              type="text"
              className={INPUT_CLASS}
              value={ingredientsRaw}
              onChange={(e) => setIngredientsRaw(e.target.value)}
              placeholder="Contoh: Bayam, Jagung manis, Tempe, Bawang merah"
            />
          </FormField>
          <FormField id="mp-note" label="Catatan (opsional)">
            <input
              id="mp-note"
              type="text"
              className={INPUT_CLASS}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Siapkan potong sayur malam sebelumnya"
            />
          </FormField>
          <Button type="submit" fullWidth>
            Simpan Menu
          </Button>
        </form>
      </ModalSheet>
    </div>
  );
}
