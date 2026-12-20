import { z } from 'zod';
import { db } from '@/db/db';
import type { FinanceCategory, Transaction, Wallet } from '@/db/types';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Convert transactions into a UTF-8 CSV string suitable for Excel / Google Sheets.
 */
export function buildTransactionsCsv(
  transactions: Transaction[],
  categories: FinanceCategory[],
  wallets: Wallet[]
): string {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const walletMap = new Map(wallets.map((w) => [w.id, w.name]));

  const header = ['Tanggal', 'Jenis', 'Kategori', 'Dompet', 'Nominal (Rp)', 'Catatan', 'Label'];
  const rows = transactions
    .filter((t) => t.deletedAt === null)
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .map((tx) => [
      tx.dateKey,
      tx.type === 'income' ? 'Pemasukan' : tx.type === 'sedekah' ? 'Sedekah' : 'Pengeluaran',
      catMap.get(tx.categoryId) ?? 'Lainnya',
      walletMap.get(tx.walletId) ?? 'Dompet',
      tx.amount,
      tx.note,
      tx.tags.join('; ')
    ]);

  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

const backupSchema = z.object({
  app: z.literal('Safa'),
  version: z.number().int().min(1),
  exportedAt: z.string(),
  data: z.object({
    wallets: z.array(z.any()),
    categories: z.array(z.any()),
    transactions: z.array(z.any()),
    walletTransfers: z.array(z.any()).optional().default([]),
    billReminders: z.array(z.any()).optional().default([]),
    recurringRules: z.array(z.any()).optional().default([]),
    savingsGoals: z.array(z.any()).optional().default([]),
    debts: z.array(z.any()).optional().default([]),
    zakatRecords: z.array(z.any()).optional().default([])
  })
});

/**
 * Export all Phase 2 financial tables as a formatted JSON backup string.
 */
export async function exportFinanceJson(): Promise<string> {
  const [
    wallets,
    categories,
    transactions,
    walletTransfers,
    billReminders,
    recurringRules,
    savingsGoals,
    debts,
    zakatRecords
  ] = await Promise.all([
    db.wallets.toArray(),
    db.categories.toArray(),
    db.transactions.toArray(),
    db.walletTransfers.toArray(),
    db.billReminders.toArray(),
    db.recurringRules.toArray(),
    db.savingsGoals.toArray(),
    db.debts.toArray(),
    db.zakatRecords.toArray()
  ]);

  return JSON.stringify(
    {
      app: 'Safa',
      version: 2,
      exportedAt: new Date().toISOString(),
      data: {
        wallets,
        categories,
        transactions,
        walletTransfers,
        billReminders,
        recurringRules,
        savingsGoals,
        debts,
        zakatRecords
      }
    },
    null,
    2
  );
}

/**
 * Validate and restore a Safa JSON backup into Dexie (upsert via bulkPut so existing IDs merge safely).
 */
export async function importFinanceJson(rawText: string): Promise<{ restoredTransactions: number }> {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new Error('Berkas bukan format JSON yang valid.');
  }

  const parsed = backupSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new Error('Struktur berkas cadangan Safa tidak cocok atau rusak.');
  }

  const { data } = parsed.data;
  await db.transaction(
    'rw',
    [
      db.wallets,
      db.categories,
      db.transactions,
      db.walletTransfers,
      db.billReminders,
      db.recurringRules,
      db.savingsGoals,
      db.debts,
      db.zakatRecords
    ],
    async () => {
      if (data.wallets.length) await db.wallets.bulkPut(data.wallets);
      if (data.categories.length) await db.categories.bulkPut(data.categories);
      if (data.transactions.length) await db.transactions.bulkPut(data.transactions);
      if (data.walletTransfers.length) await db.walletTransfers.bulkPut(data.walletTransfers);
      if (data.billReminders.length) await db.billReminders.bulkPut(data.billReminders);
      if (data.recurringRules.length) await db.recurringRules.bulkPut(data.recurringRules);
      if (data.savingsGoals.length) await db.savingsGoals.bulkPut(data.savingsGoals);
      if (data.debts.length) await db.debts.bulkPut(data.debts);
      if (data.zakatRecords.length) await db.zakatRecords.bulkPut(data.zakatRecords);
    }
  );

  return { restoredTransactions: data.transactions.length };
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
