import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/db';
import { ensureFinanceSeed } from '@/db/seed';
import { processDueRecurringRules } from '@/features/keuangan/recurringService';
import {
  buildTransactionsCsv,
  exportFinanceJson,
  importFinanceJson
} from '@/utils/exportImport';

describe('Recurring transactions & Export/Import backup', () => {
  beforeEach(async () => {
    await db.wallets.clear();
    await db.categories.clear();
    await db.transactions.clear();
    await db.recurringRules.clear();
    await ensureFinanceSeed();
  });

  it('generates due recurring transactions once without duplicating on repeat runs', async () => {
    const wallet = (await db.wallets.toArray())[0];
    const cat = (await db.categories.toArray())[0];
    const now = Date.now();

    await db.recurringRules.add({
      id: 'rule-1',
      title: 'Infaq Jumat',
      type: 'sedekah',
      amount: 50000,
      categoryId: cat.id,
      walletId: wallet.id,
      frequency: 'weekly',
      startDate: '2026-12-01',
      lastGeneratedDate: null,
      isActive: true,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });

    // Dec 1, Dec 8, Dec 15 -> 3 occurrences up to Dec 16
    const firstRun = await processDueRecurringRules('2026-12-16');
    expect(firstRun).toBe(3);

    // Second run on same date generates 0
    const secondRun = await processDueRecurringRules('2026-12-16');
    expect(secondRun).toBe(0);
  });

  it('exports CSV and round-trips JSON backup safely while rejecting malformed input', async () => {
    const wallets = await db.wallets.toArray();
    const cats = await db.categories.toArray();
    const now = Date.now();

    await db.transactions.add({
      id: 'tx-export-1',
      type: 'expense',
      amount: 125000,
      categoryId: cats[3].id,
      walletId: wallets[0].id,
      dateKey: '2026-12-16',
      note: 'Belanja sayur, ikan & tempe',
      tags: ['dapur'],
      splitGroupId: null,
      recurringRuleId: null,
      debtId: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });

    const txs = await db.transactions.toArray();
    const csv = buildTransactionsCsv(txs, cats, wallets);
    expect(csv).toContain('Tanggal,Jenis,Kategori');
    expect(csv).toContain('"Belanja sayur, ikan & tempe"');

    const json = await exportFinanceJson();
    await db.transactions.clear();
    expect(await db.transactions.count()).toBe(0);

    const restored = await importFinanceJson(json);
    expect(restored.restoredTransactions).toBe(1);
    expect(await db.transactions.count()).toBe(1);

    await expect(importFinanceJson('not-json')).rejects.toThrow(/JSON/i);
    await expect(importFinanceJson('{"app":"Other"}')).rejects.toThrow(/tidak cocok/i);
  });
});
