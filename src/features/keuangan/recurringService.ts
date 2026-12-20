import { db } from '@/db/db';
import { createId } from '@/utils/id';
import { toDateKey } from '@/utils/date';
import { advanceByFrequency } from './financeMath';

/**
 * Generate any overdue recurring transactions up to todayKey.
 * Safe to invoke on app launch; caps catch-up at 12 occurrences per rule to avoid runaway loops.
 */
export async function processDueRecurringRules(todayKey: string = toDateKey()): Promise<number> {
  const rules = await db.recurringRules
    .filter((r) => r.deletedAt === null && r.isActive)
    .toArray();

  if (rules.length === 0) return 0;

  let generatedCount = 0;
  const now = Date.now();

  for (const rule of rules) {
    let nextDate = rule.lastGeneratedDate
      ? advanceByFrequency(rule.lastGeneratedDate, rule.frequency)
      : rule.startDate;

    let guard = 0;
    let lastCreated: string | null = rule.lastGeneratedDate;

    while (nextDate <= todayKey && guard < 12) {
      await db.transactions.add({
        id: createId(),
        type: rule.type,
        amount: rule.amount,
        categoryId: rule.categoryId,
        walletId: rule.walletId,
        dateKey: nextDate,
        note: `${rule.title} (Rutin)`,
        tags: ['rutin'],
        splitGroupId: null,
        recurringRuleId: rule.id,
        debtId: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });
      lastCreated = nextDate;
      generatedCount += 1;
      nextDate = advanceByFrequency(nextDate, rule.frequency);
      guard += 1;
    }

    if (lastCreated !== rule.lastGeneratedDate) {
      await db.recurringRules.update(rule.id, {
        lastGeneratedDate: lastCreated,
        updatedAt: now,
        syncStatus: 'pending'
      });
    }
  }

  return generatedCount;
}
