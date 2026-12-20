import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '@/db/db';
import type { Challenge, ChallengeLog, HaidCycle, PantryItem, QadhaFastEntry } from '@/db/types';
import { getPantryFreshness, getUrgentPantryItems } from '@/features/dapur/pantryUtils';
import { getChallengeProgress, getQadhaSummary } from '@/features/dapur/qadhaUtils';
import App from '@/App';

describe('Phase 3 logic: Pantry freshness, Qadha summary & Challenges', () => {
  it('classifies pantry freshness accurately against todayKey', () => {
    expect(getPantryFreshness('2026-12-15', '2026-12-16').status).toBe('expired');
    expect(getPantryFreshness('2026-12-16', '2026-12-16').status).toBe('soon');
    expect(getPantryFreshness('2026-12-18', '2026-12-16').status).toBe('soon');
    expect(getPantryFreshness('2026-12-25', '2026-12-16').status).toBe('fresh');
    expect(getPantryFreshness(null, '2026-12-16').status).toBe('unknown');
  });

  it('filters urgent pantry items excluding empty items', () => {
    const base: Omit<PantryItem, 'id' | 'name' | 'expiredDate' | 'fraction'> = {
      category: 'Sayuran',
      storageLocation: 'Kulkas Bawah',
      quantityLabel: '1 ikat',
      purchaseDate: '2026-12-14',
      notes: null,
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
      syncStatus: 'local'
    };

    const items: PantryItem[] = [
      { ...base, id: '1', name: 'Tahu putih', expiredDate: '2026-12-17', fraction: 'half' },
      { ...base, id: '2', name: 'Bayam habis', expiredDate: '2026-12-15', fraction: 'empty' },
      { ...base, id: '3', name: 'Wortel segar', expiredDate: '2026-12-28', fraction: 'full' }
    ];

    const urgent = getUrgentPantryItems(items, '2026-12-16');
    expect(urgent).toHaveLength(1);
    expect(urgent[0].item.name).toBe('Tahu putih');
  });

  it('computes Qadha summary and detects unimported Ramadan Haid cycles', () => {
    const entries: QadhaFastEntry[] = [
      {
        id: 'q1',
        yearHijri: '1447 H',
        totalDaysOwed: 7,
        completedDates: ['2026-05-01', '2026-05-04'],
        sourceCycleId: null,
        notes: null,
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        syncStatus: 'local'
      }
    ];
    const cycles: HaidCycle[] = [
      {
        id: 'hc-ramadan',
        startDate: '2026-03-05',
        endDate: '2026-03-10',
        isRamadan: true,
        qadhaDaysRecorded: 6,
        notes: null,
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        syncStatus: 'local'
      }
    ];

    const summary = getQadhaSummary(entries, cycles);
    expect(summary.totalOwed).toBe(7);
    expect(summary.totalCompleted).toBe(2);
    expect(summary.remaining).toBe(5);
    expect(summary.unimportedRamadanCycles).toHaveLength(1);
  });

  it('calculates challenge progress percentage across days and habits', () => {
    const ch: Challenge = {
      id: 'ch1',
      title: '10 Hari Dzikir',
      startDate: '2026-12-10',
      endDate: '2026-12-19',
      habitItems: [
        { id: 'h1', title: 'Dzikir pagi' },
        { id: 'h2', title: 'Dzikir petang' }
      ],
      notes: null,
      isArchived: false,
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
      syncStatus: 'local'
    };
    const logs: ChallengeLog[] = [
      { id: 'l1', challengeId: 'ch1', habitItemId: 'h1', dateKey: '2026-12-10', completed: true, createdAt: 1, updatedAt: 1, deletedAt: null, syncStatus: 'local' },
      { id: 'l2', challengeId: 'ch1', habitItemId: 'h2', dateKey: '2026-12-10', completed: true, createdAt: 1, updatedAt: 1, deletedAt: null, syncStatus: 'local' },
      { id: 'l3', challengeId: 'ch1', habitItemId: 'h1', dateKey: '2026-12-11', completed: true, createdAt: 1, updatedAt: 1, deletedAt: null, syncStatus: 'local' },
      { id: 'l4', challengeId: 'ch1', habitItemId: 'h2', dateKey: '2026-12-11', completed: true, createdAt: 1, updatedAt: 1, deletedAt: null, syncStatus: 'local' }
    ];

    const prog = getChallengeProgress(ch, logs, '2026-12-16');
    expect(prog.totalDays).toBe(10);
    expect(prog.currentDay).toBe(7);
    expect(prog.percent).toBe(20); // 4 / 20 slots
  });
});

describe('Phase 3 UI integration: Pantry -> QuickAdd Belanja Dapur', () => {
  beforeEach(async () => {
    await db.preferences.clear();
    await db.pantryItems.clear();
    await db.wallets.clear();
    await db.categories.clear();
    await db.transactions.clear();
    window.history.pushState({}, '', '/dapur');
  });

  it('adds a pantry item and opens Catat Cepat prefilled for Belanja Dapur', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByRole('heading', { name: /Stok Dapur & Kulkas/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Tambah Bahan Pertama/i }));
    await user.type(screen.getByLabelText(/Nama bahan makanan/i), 'Tempe mendoan');
    await user.click(screen.getByRole('button', { name: /Simpan ke Stok Dapur/i }));

    expect(await screen.findByText('Tempe mendoan')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Catat Belanja/i }));
    expect(await screen.findByRole('dialog', { name: /Catat Cepat/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Catatan singkat/i)).toHaveValue('Belanja stok dapur: Tempe mendoan');
  });
});
