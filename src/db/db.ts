import Dexie, { type EntityTable } from 'dexie';
import type {
  AnnualGoal,
  BillReminder,
  Challenge,
  ChallengeLog,
  DailyRoutine,
  DebtRecord,
  FinanceCategory,
  FocusSession,
  HaidCycle,
  ModuleEntitlement,
  PantryItem,
  PlanTask,
  QadhaFastEntry,
  QuickTemplate,
  ReadingItem,
  RecurringRule,
  RoutineLog,
  SavingsGoal,
  Transaction,
  UserPreferences,
  Wallet,
  WalletTransfer,
  WellnessLog,
  ZakatRecord
} from './types';

export class SafaDatabase extends Dexie {
  // Phase 0 & 1
  preferences!: EntityTable<UserPreferences, 'key'>;
  dailyRoutines!: EntityTable<DailyRoutine, 'id'>;
  routineLogs!: EntityTable<RoutineLog, 'id'>;
  tasks!: EntityTable<PlanTask, 'id'>;
  haidCycles!: EntityTable<HaidCycle, 'id'>;
  focusSessions!: EntityTable<FocusSession, 'id'>;

  // Phase 2: Keuangan Syariah & Rumah Tangga
  wallets!: EntityTable<Wallet, 'id'>;
  categories!: EntityTable<FinanceCategory, 'id'>;
  transactions!: EntityTable<Transaction, 'id'>;
  walletTransfers!: EntityTable<WalletTransfer, 'id'>;
  recurringRules!: EntityTable<RecurringRule, 'id'>;
  billReminders!: EntityTable<BillReminder, 'id'>;
  savingsGoals!: EntityTable<SavingsGoal, 'id'>;
  debts!: EntityTable<DebtRecord, 'id'>;
  zakatRecords!: EntityTable<ZakatRecord, 'id'>;
  quickTemplates!: EntityTable<QuickTemplate, 'id'>;

  // Phase 3: Rumah Tangga, Tantangan, Qadha, Kesejahteraan, Bacaan & Target Tahunan
  pantryItems!: EntityTable<PantryItem, 'id'>;
  challenges!: EntityTable<Challenge, 'id'>;
  challengeLogs!: EntityTable<ChallengeLog, 'id'>;
  qadhaFasts!: EntityTable<QadhaFastEntry, 'id'>;
  wellnessLogs!: EntityTable<WellnessLog, 'id'>;
  readingItems!: EntityTable<ReadingItem, 'id'>;
  annualGoals!: EntityTable<AnnualGoal, 'id'>;

  // Modular Super App Entitlements
  moduleEntitlements!: EntityTable<ModuleEntitlement, 'id'>;

  constructor(name = 'SafaDB') {
    super(name);

    this.version(1).stores({
      preferences: '&key',
      dailyRoutines: '&id, zone, orderIndex, isActive, deletedAt, updatedAt',
      routineLogs: '&id, routineId, dateKey, [routineId+dateKey], deletedAt',
      tasks: '&id, dateKey, isPriority, completed, deletedAt, updatedAt',
      haidCycles: '&id, startDate, endDate, deletedAt',
      focusSessions: '&id, dateKey, mode, deletedAt'
    });

    this.version(2).stores({
      preferences: '&key',
      dailyRoutines: '&id, zone, orderIndex, isActive, deletedAt, updatedAt',
      routineLogs: '&id, routineId, dateKey, [routineId+dateKey], deletedAt',
      tasks: '&id, dateKey, isPriority, completed, deletedAt, updatedAt',
      haidCycles: '&id, startDate, endDate, deletedAt',
      focusSessions: '&id, dateKey, mode, deletedAt',
      wallets: '&id, type, orderIndex, deletedAt',
      categories: '&id, type, scope, orderIndex, deletedAt',
      transactions: '&id, type, categoryId, walletId, dateKey, splitGroupId, debtId, deletedAt',
      walletTransfers: '&id, fromWalletId, toWalletId, dateKey, deletedAt',
      recurringRules: '&id, isActive, frequency, deletedAt',
      billReminders: '&id, dueDay, isActive, deletedAt',
      savingsGoals: '&id, purpose, deletedAt',
      debts: '&id, type, isPaid, dueDate, deletedAt',
      zakatRecords: '&id, kind, dateKey, deletedAt',
      quickTemplates: '&id, usageCount, deletedAt'
    });

    this.version(3).stores({
      preferences: '&key',
      dailyRoutines: '&id, zone, orderIndex, isActive, deletedAt, updatedAt',
      routineLogs: '&id, routineId, dateKey, [routineId+dateKey], deletedAt',
      tasks: '&id, dateKey, isPriority, completed, deletedAt, updatedAt',
      haidCycles: '&id, startDate, endDate, deletedAt',
      focusSessions: '&id, dateKey, mode, deletedAt',
      wallets: '&id, type, orderIndex, deletedAt',
      categories: '&id, type, scope, orderIndex, deletedAt',
      transactions: '&id, type, categoryId, walletId, dateKey, splitGroupId, debtId, deletedAt',
      walletTransfers: '&id, fromWalletId, toWalletId, dateKey, deletedAt',
      recurringRules: '&id, isActive, frequency, deletedAt',
      billReminders: '&id, dueDay, isActive, deletedAt',
      savingsGoals: '&id, purpose, deletedAt',
      debts: '&id, type, isPaid, dueDate, deletedAt',
      zakatRecords: '&id, kind, dateKey, deletedAt',
      quickTemplates: '&id, usageCount, deletedAt',
      pantryItems: '&id, storageLocation, category, expiredDate, fraction, deletedAt',
      challenges: '&id, startDate, endDate, isArchived, deletedAt',
      challengeLogs: '&id, challengeId, habitItemId, dateKey, deletedAt',
      qadhaFasts: '&id, yearHijri, sourceCycleId, deletedAt',
      wellnessLogs: '&id, dateKey, deletedAt',
      readingItems: '&id, status, category, deletedAt',
      annualGoals: '&id, year, area, isCompleted, deletedAt'
    });

    this.version(4).stores({
      preferences: '&key',
      dailyRoutines: '&id, zone, orderIndex, isActive, deletedAt, updatedAt',
      routineLogs: '&id, routineId, dateKey, [routineId+dateKey], deletedAt',
      tasks: '&id, dateKey, isPriority, completed, deletedAt, updatedAt',
      haidCycles: '&id, startDate, endDate, deletedAt',
      focusSessions: '&id, dateKey, mode, deletedAt',
      wallets: '&id, type, orderIndex, deletedAt',
      categories: '&id, type, scope, orderIndex, deletedAt',
      transactions: '&id, type, categoryId, walletId, dateKey, splitGroupId, debtId, deletedAt',
      walletTransfers: '&id, fromWalletId, toWalletId, dateKey, deletedAt',
      recurringRules: '&id, isActive, frequency, deletedAt',
      billReminders: '&id, dueDay, isActive, deletedAt',
      savingsGoals: '&id, purpose, deletedAt',
      debts: '&id, type, isPaid, dueDate, deletedAt',
      zakatRecords: '&id, kind, dateKey, deletedAt',
      quickTemplates: '&id, usageCount, deletedAt',
      pantryItems: '&id, storageLocation, category, expiredDate, fraction, deletedAt',
      challenges: '&id, startDate, endDate, isArchived, deletedAt',
      challengeLogs: '&id, challengeId, habitItemId, dateKey, deletedAt',
      qadhaFasts: '&id, yearHijri, sourceCycleId, deletedAt',
      wellnessLogs: '&id, dateKey, deletedAt',
      readingItems: '&id, status, category, deletedAt',
      annualGoals: '&id, year, area, isCompleted, deletedAt',
      moduleEntitlements: '&id, &moduleId, unlocked, enabled, orderIndex, deletedAt'
    });
  }
}

export const db = new SafaDatabase();
