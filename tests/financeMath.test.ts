import { describe, expect, it } from 'vitest';
import type { DebtRecord, FinanceCategory, Transaction, Wallet, WalletTransfer } from '@/db/types';
import {
  calculateCategoryBudgets,
  calculateWalletBalance,
  getDebtRemaining,
  getSalaryCycle,
  shiftSalaryCycle
} from '@/features/keuangan/financeMath';
import { calculateZakatFitrah, calculateZakatMaal } from '@/utils/zakat';

describe('Salary-day cycle math', () => {
  it('computes 25th-to-24th cycle accurately across month boundaries', () => {
    const cycle = getSalaryCycle('2026-12-16', 25);
    expect(cycle.startKey).toBe('2026-11-25');
    expect(cycle.endKey).toBe('2026-12-24');

    const prev = shiftSalaryCycle('2026-12-16', 25, -1);
    expect(prev.startKey).toBe('2026-10-25');
    expect(prev.endKey).toBe('2026-11-24');
  });

  it('handles salaryDay = 1 across February (non-leap year 2026)', () => {
    const feb = getSalaryCycle('2026-02-14', 1);
    expect(feb.startKey).toBe('2026-02-01');
    expect(feb.endKey).toBe('2026-02-28');
  });
});

describe('Wallet balance, budgets, and Qardh math', () => {
  const wallet: Wallet = {
    id: 'w1',
    name: 'Bank Syariah',
    type: 'bank',
    initialBalance: 1000000,
    manualAdjustment: 50000,
    note: null,
    isDefault: true,
    orderIndex: 0,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    syncStatus: 'local'
  };

  it('computes live wallet balance with income, expense, sedekah, and transfers', () => {
    const txs: Transaction[] = [
      {
        id: 't1',
        type: 'income',
        amount: 5000000,
        categoryId: 'c-inc',
        walletId: 'w1',
        dateKey: '2026-12-01',
        note: 'Gaji',
        tags: [],
        splitGroupId: null,
        recurringRuleId: null,
        debtId: null,
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        syncStatus: 'local'
      },
      {
        id: 't2',
        type: 'expense',
        amount: 750000,
        categoryId: 'c-food',
        walletId: 'w1',
        dateKey: '2026-12-05',
        note: 'Belanja',
        tags: [],
        splitGroupId: null,
        recurringRuleId: null,
        debtId: null,
        createdAt: 2,
        updatedAt: 2,
        deletedAt: null,
        syncStatus: 'local'
      },
      {
        id: 't3',
        type: 'sedekah',
        amount: 200000,
        categoryId: 'c-sed',
        walletId: 'w1',
        dateKey: '2026-12-06',
        note: 'Infaq',
        tags: [],
        splitGroupId: null,
        recurringRuleId: null,
        debtId: null,
        createdAt: 3,
        updatedAt: 3,
        deletedAt: null,
        syncStatus: 'local'
      }
    ];
    const transfers: WalletTransfer[] = [
      {
        id: 'tr1',
        fromWalletId: 'w1',
        toWalletId: 'w2',
        amount: 500000,
        dateKey: '2026-12-07',
        note: 'Tarik tunai',
        createdAt: 4,
        updatedAt: 4,
        deletedAt: null,
        syncStatus: 'local'
      }
    ];

    // 1,000,000 + 50,000 + 5,000,000 - 750,000 - 200,000 - 500,000 = 4,600,000
    expect(calculateWalletBalance(wallet, txs, transfers)).toBe(4600000);
  });

  it('classifies budget statuses accurately (Aman / Mendekati batas / Melebihi batas)', () => {
    const cats: FinanceCategory[] = [
      {
        id: 'c1',
        name: 'Belanja Dapur',
        type: 'expense',
        scope: 'rumah_tangga',
        budgetLimit: 1000000,
        orderIndex: 0,
        isArchived: false,
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        syncStatus: 'local'
      },
      {
        id: 'c2',
        name: 'Transportasi',
        type: 'expense',
        scope: 'rumah_tangga',
        budgetLimit: 500000,
        orderIndex: 1,
        isArchived: false,
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        syncStatus: 'local'
      },
      {
        id: 'c3',
        name: 'Pendidikan',
        type: 'expense',
        scope: 'rumah_tangga',
        budgetLimit: 300000,
        orderIndex: 2,
        isArchived: false,
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        syncStatus: 'local'
      }
    ];

    const txs: Transaction[] = [
      {
        id: 'x1',
        type: 'expense',
        amount: 500000,
        categoryId: 'c1',
        walletId: 'w1',
        dateKey: '2026-12-10',
        note: 'Sayur',
        tags: [],
        splitGroupId: null,
        recurringRuleId: null,
        debtId: null,
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        syncStatus: 'local'
      },
      {
        id: 'x2',
        type: 'expense',
        amount: 425000,
        categoryId: 'c2',
        walletId: 'w1',
        dateKey: '2026-12-11',
        note: 'Bensin',
        tags: [],
        splitGroupId: null,
        recurringRuleId: null,
        debtId: null,
        createdAt: 2,
        updatedAt: 2,
        deletedAt: null,
        syncStatus: 'local'
      },
      {
        id: 'x3',
        type: 'expense',
        amount: 350000,
        categoryId: 'c3',
        walletId: 'w1',
        dateKey: '2026-12-12',
        note: 'Buku',
        tags: [],
        splitGroupId: null,
        recurringRuleId: null,
        debtId: null,
        createdAt: 3,
        updatedAt: 3,
        deletedAt: null,
        syncStatus: 'local'
      }
    ];

    const result = calculateCategoryBudgets(cats, txs);
    expect(result[0].tone).toBe('safe');
    expect(result[1].tone).toBe('warn');
    expect(result[2].tone).toBe('over');
  });

  it('computes Qardh remaining balance across partial payments', () => {
    const debt: DebtRecord = {
      id: 'd1',
      type: 'receivable',
      personName: 'Mbak Rahma',
      totalAmount: 500000,
      dueDate: null,
      note: null,
      walletId: null,
      isPaid: false,
      payments: [
        { id: 'p1', amount: 200000, dateKey: '2026-12-01', walletId: null, transactionId: null, note: null, createdAt: 1 },
        { id: 'p2', amount: 150000, dateKey: '2026-12-10', walletId: null, transactionId: null, note: null, createdAt: 2 }
      ],
      createdAt: 1,
      updatedAt: 2,
      deletedAt: null,
      syncStatus: 'local'
    };
    expect(getDebtRemaining(debt)).toBe(150000);
  });
});

describe('Zakat Maal & Zakat Fitrah calculations', () => {
  it('calculates 2.5% Zakat Maal when net wealth meets 85g gold nisab', () => {
    const res = calculateZakatMaal(210000000, 10000000, 1500000);
    // Net wealth = 200,000,000; Nisab = 85 * 1,500,000 = 127,500,000; 2.5% = 5,000,000
    expect(res.nisabAmount).toBe(127500000);
    expect(res.isObligatory).toBe(true);
    expect(res.zakatDue).toBe(5000000);
  });

  it('returns 0 when below nisab', () => {
    const res = calculateZakatMaal(50000000, 0, 1550000);
    expect(res.isObligatory).toBe(false);
    expect(res.zakatDue).toBe(0);
  });

  it('calculates Zakat Fitrah rice and cash totals', () => {
    const res = calculateZakatFitrah(4, 45000);
    expect(res.riceKgTotal).toBe(10);
    expect(res.cashTotal).toBe(180000);
  });
});
