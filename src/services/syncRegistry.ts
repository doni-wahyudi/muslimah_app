import type { Table } from 'dexie';
import { db } from '@/db/db';
import type { BaseEntity, DzikirDailyLog, ModuleEntitlement } from '@/db/types';

export type SyncEntityType =
  | 'daily_routines'
  | 'routine_logs'
  | 'tasks'
  | 'haid_cycles'
  | 'focus_sessions'
  | 'wallets'
  | 'categories'
  | 'transactions'
  | 'wallet_transfers'
  | 'bill_reminders'
  | 'recurring_rules'
  | 'savings_goals'
  | 'debts'
  | 'zakat_records'
  | 'quick_templates'
  | 'pantry_items'
  | 'challenges'
  | 'challenge_logs'
  | 'qadha_fasts'
  | 'wellness_logs'
  | 'reading_items'
  | 'annual_goals'
  | 'dzikir_logs'
  | 'khatam_plans'
  | 'hafalan_items'
  | 'meal_plans'
  | 'shopping_items'
  | 'business_entries'
  | 'business_orders'
  | 'arisan_groups'
  | 'kajian_notes';

export interface SyncTableMapping {
  entityType: SyncEntityType;
  getTable: () => Table<BaseEntity, string>;
}

/**
 * 1-to-1 mapping of all 31 Dexie BaseEntity tables to `public.user_sync_records.entity_type`.
 */
export const SYNC_TABLE_MAPPINGS: SyncTableMapping[] = [
  { entityType: 'daily_routines', getTable: () => db.dailyRoutines as unknown as Table<BaseEntity, string> },
  { entityType: 'routine_logs', getTable: () => db.routineLogs as unknown as Table<BaseEntity, string> },
  { entityType: 'tasks', getTable: () => db.tasks as unknown as Table<BaseEntity, string> },
  { entityType: 'haid_cycles', getTable: () => db.haidCycles as unknown as Table<BaseEntity, string> },
  { entityType: 'focus_sessions', getTable: () => db.focusSessions as unknown as Table<BaseEntity, string> },
  { entityType: 'wallets', getTable: () => db.wallets as unknown as Table<BaseEntity, string> },
  { entityType: 'categories', getTable: () => db.categories as unknown as Table<BaseEntity, string> },
  { entityType: 'transactions', getTable: () => db.transactions as unknown as Table<BaseEntity, string> },
  { entityType: 'wallet_transfers', getTable: () => db.walletTransfers as unknown as Table<BaseEntity, string> },
  { entityType: 'bill_reminders', getTable: () => db.billReminders as unknown as Table<BaseEntity, string> },
  { entityType: 'recurring_rules', getTable: () => db.recurringRules as unknown as Table<BaseEntity, string> },
  { entityType: 'savings_goals', getTable: () => db.savingsGoals as unknown as Table<BaseEntity, string> },
  { entityType: 'debts', getTable: () => db.debts as unknown as Table<BaseEntity, string> },
  { entityType: 'zakat_records', getTable: () => db.zakatRecords as unknown as Table<BaseEntity, string> },
  { entityType: 'quick_templates', getTable: () => db.quickTemplates as unknown as Table<BaseEntity, string> },
  { entityType: 'pantry_items', getTable: () => db.pantryItems as unknown as Table<BaseEntity, string> },
  { entityType: 'challenges', getTable: () => db.challenges as unknown as Table<BaseEntity, string> },
  { entityType: 'challenge_logs', getTable: () => db.challengeLogs as unknown as Table<BaseEntity, string> },
  { entityType: 'qadha_fasts', getTable: () => db.qadhaFasts as unknown as Table<BaseEntity, string> },
  { entityType: 'wellness_logs', getTable: () => db.wellnessLogs as unknown as Table<BaseEntity, string> },
  { entityType: 'reading_items', getTable: () => db.readingItems as unknown as Table<BaseEntity, string> },
  { entityType: 'annual_goals', getTable: () => db.annualGoals as unknown as Table<BaseEntity, string> },
  { entityType: 'dzikir_logs', getTable: () => db.dzikirLogs as unknown as Table<BaseEntity, string> },
  { entityType: 'khatam_plans', getTable: () => db.khatamPlans as unknown as Table<BaseEntity, string> },
  { entityType: 'hafalan_items', getTable: () => db.hafalanItems as unknown as Table<BaseEntity, string> },
  { entityType: 'meal_plans', getTable: () => db.mealPlans as unknown as Table<BaseEntity, string> },
  { entityType: 'shopping_items', getTable: () => db.shoppingItems as unknown as Table<BaseEntity, string> },
  { entityType: 'business_entries', getTable: () => db.businessEntries as unknown as Table<BaseEntity, string> },
  { entityType: 'business_orders', getTable: () => db.businessOrders as unknown as Table<BaseEntity, string> },
  { entityType: 'arisan_groups', getTable: () => db.arisanGroups as unknown as Table<BaseEntity, string> },
  { entityType: 'kajian_notes', getTable: () => db.kajianNotes as unknown as Table<BaseEntity, string> }
];

export const SYNC_TABLE_BY_TYPE = new Map<SyncEntityType, SyncTableMapping>(
  SYNC_TABLE_MAPPINGS.map((m) => [m.entityType, m])
);

export type ConflictWinner = 'remote' | 'local' | 'equal';

/**
 * Pure Last-Write-Wins (LWW) conflict resolver comparing local vs remote `updatedAt`.
 */
export function resolveEntityConflict(
  local: Pick<BaseEntity, 'updatedAt' | 'syncStatus'> | undefined,
  remoteUpdatedAt: number
): ConflictWinner {
  if (!local) return 'remote';
  if (remoteUpdatedAt > local.updatedAt) return 'remote';
  if (local.updatedAt > remoteUpdatedAt) return 'local';
  if (local.syncStatus !== 'synced') return 'local';
  return 'equal';
}

/**
 * Smart union merge for DzikirDailyLog when two devices record dzikir on the same dateKey.
 */
export function mergeDzikirLogs(
  local: DzikirDailyLog,
  remote: DzikirDailyLog
): DzikirDailyLog {
  const mergedIds = Array.from(new Set([...local.completedIds, ...remote.completedIds]));
  const newestUpdatedAt = Math.max(local.updatedAt, remote.updatedAt);
  return {
    ...local,
    tasbihCount: Math.max(local.tasbihCount, remote.tasbihCount),
    completedIds: mergedIds,
    deletedAt: newestUpdatedAt === remote.updatedAt ? remote.deletedAt : local.deletedAt,
    updatedAt: newestUpdatedAt,
    syncStatus: 'synced'
  };
}

/**
 * Smart merge for ModuleEntitlement preserving unlocked ownership across devices.
 */
export function mergeEntitlements(
  local: ModuleEntitlement,
  remote: ModuleEntitlement
): ModuleEntitlement {
  const remoteIsNewer = remote.updatedAt >= local.updatedAt;
  return {
    ...local,
    unlocked: local.unlocked || remote.unlocked,
    enabled: remoteIsNewer ? remote.enabled : local.enabled,
    source: remote.unlocked && !local.unlocked ? remote.source : local.source,
    purchasedAt: local.purchasedAt ?? remote.purchasedAt,
    orderRef: local.orderRef ?? remote.orderRef,
    orderIndex: remoteIsNewer ? remote.orderIndex : local.orderIndex,
    updatedAt: Math.max(local.updatedAt, remote.updatedAt),
    syncStatus: 'synced'
  };
}
