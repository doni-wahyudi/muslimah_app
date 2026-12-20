import type {
  BillReminder,
  DebtRecord,
  FinanceCategory,
  Transaction,
  Wallet,
  WalletTransfer
} from '@/db/types';
import { addDaysToKey, formatDateShortIndo, parseDateKey, toDateKey } from '@/utils/date';

export interface SalaryCycle {
  startKey: string; // YYYY-MM-DD inclusive
  endKey: string; // YYYY-MM-DD inclusive
  cycleKey: string; // YYYY-MM of start month
  label: string; // e.g. "25 Nov s.d. 24 Des 2026"
}

function clampDay(year: number, monthIndex: number, desiredDay: number): number {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  return Math.min(Math.max(1, desiredDay), daysInMonth);
}

/**
 * Compute the active salary-day budget cycle containing `referenceDateKey`.
 * Example: salaryDay = 25, reference = 2026-12-16 -> 2026-11-25 .. 2026-12-24.
 * Example: salaryDay = 1, reference = 2026-12-16 -> 2026-12-01 .. 2026-12-31.
 */
export function getSalaryCycle(referenceDateKey: string, salaryDay: number): SalaryCycle {
  const safeSalaryDay = Math.min(28, Math.max(1, Math.floor(salaryDay || 1)));
  const ref = parseDateKey(referenceDateKey);
  const year = ref.getFullYear();
  const month = ref.getMonth();
  const day = ref.getDate();

  let startYear = year;
  let startMonth = month;

  if (day < safeSalaryDay) {
    startMonth -= 1;
    if (startMonth < 0) {
      startMonth = 11;
      startYear -= 1;
    }
  }

  const startDay = clampDay(startYear, startMonth, safeSalaryDay);
  const startDate = new Date(startYear, startMonth, startDay, 12, 0, 0);

  // Next cycle starts on the same salaryDay of the following month; end is 1 day prior.
  let nextYear = startYear;
  let nextMonth = startMonth + 1;
  if (nextMonth > 11) {
    nextMonth = 0;
    nextYear += 1;
  }
  const nextStartDay = clampDay(nextYear, nextMonth, safeSalaryDay);
  const nextStartDate = new Date(nextYear, nextMonth, nextStartDay, 12, 0, 0);
  const endDate = new Date(nextStartDate);
  endDate.setDate(endDate.getDate() - 1);

  const startKey = toDateKey(startDate);
  const endKey = toDateKey(endDate);
  const cycleKey = `${startYear}-${String(startMonth + 1).padStart(2, '0')}`;
  const label = `${formatDateShortIndo(startKey)} s.d. ${formatDateShortIndo(endKey)} ${endDate.getFullYear()}`;

  return { startKey, endKey, cycleKey, label };
}

/**
 * Shift a salary cycle backward or forward by `offsetMonths`.
 */
export function shiftSalaryCycle(
  referenceDateKey: string,
  salaryDay: number,
  offsetMonths: number
): SalaryCycle {
  const base = getSalaryCycle(referenceDateKey, salaryDay);
  if (offsetMonths === 0) return base;
  const start = parseDateKey(base.startKey);
  const target = new Date(start.getFullYear(), start.getMonth() + offsetMonths, start.getDate(), 12, 0, 0);
  return getSalaryCycle(toDateKey(target), salaryDay);
}

/**
 * Calculate live balance for a single wallet from initialBalance + transactions + transfers + adjustment.
 */
export function calculateWalletBalance(
  wallet: Wallet,
  transactions: Transaction[],
  transfers: WalletTransfer[]
): number {
  let balance = wallet.initialBalance + wallet.manualAdjustment;

  for (const tx of transactions) {
    if (tx.deletedAt !== null || tx.walletId !== wallet.id) continue;
    if (tx.type === 'income') {
      balance += tx.amount;
    } else {
      balance -= tx.amount;
    }
  }

  for (const tr of transfers) {
    if (tr.deletedAt !== null) continue;
    if (tr.toWalletId === wallet.id) balance += tr.amount;
    if (tr.fromWalletId === wallet.id) balance -= tr.amount;
  }

  return balance;
}

export interface CategoryBudgetStatus {
  category: FinanceCategory;
  spent: number;
  limit: number;
  percent: number;
  remaining: number;
  tone: 'safe' | 'warn' | 'over';
  statusLabel: string;
}

/**
 * Compute budget status for every expense category that has a budgetLimit > 0.
 */
export function calculateCategoryBudgets(
  categories: FinanceCategory[],
  cycleTransactions: Transaction[]
): CategoryBudgetStatus[] {
  const spentMap = new Map<string, number>();
  for (const tx of cycleTransactions) {
    if (tx.deletedAt !== null || tx.type === 'income') continue;
    spentMap.set(tx.categoryId, (spentMap.get(tx.categoryId) ?? 0) + tx.amount);
  }

  return categories
    .filter((c) => c.deletedAt === null && !c.isArchived && c.type === 'expense' && (c.budgetLimit ?? 0) > 0)
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((category) => {
      const limit = category.budgetLimit ?? 0;
      const spent = spentMap.get(category.id) ?? 0;
      const percent = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      const remaining = limit - spent;
      const tone: 'safe' | 'warn' | 'over' =
        percent > 100 ? 'over' : percent >= 80 ? 'warn' : 'safe';
      const statusLabel =
        tone === 'over'
          ? 'Melebihi batas'
          : tone === 'warn'
            ? 'Mendekati batas'
            : 'Aman';
      return { category, spent, limit, percent, remaining, tone, statusLabel };
    });
}

/**
 * Compute remaining amount on a Qardh debt/receivable record.
 */
export function getDebtRemaining(debt: DebtRecord): number {
  const paid = debt.payments.reduce((sum, p) => sum + p.amount, 0);
  return Math.max(0, debt.totalAmount - paid);
}

export interface UpcomingBillItem {
  bill: BillReminder;
  dueDateKey: string;
  daysUntilDue: number;
  isOverdue: boolean;
  isPaidThisMonth: boolean;
}

/**
 * Return active bill reminders sorted by nearest due date.
 */
export function getUpcomingBills(
  bills: BillReminder[],
  todayKey: string = toDateKey()
): UpcomingBillItem[] {
  const today = parseDateKey(todayKey);
  const year = today.getFullYear();
  const month = today.getMonth();
  const currentMonthKey = `${year}-${String(month + 1).padStart(2, '0')}`;

  return bills
    .filter((b) => b.deletedAt === null && b.isActive)
    .map((bill) => {
      const clamped = clampDay(year, month, bill.dueDay);
      const dueDate = new Date(year, month, clamped, 12, 0, 0);
      const dueDateKey = toDateKey(dueDate);
      const diffDays = Math.round(
        (dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
      );
      const isPaidThisMonth = bill.lastPaidCycleKey === currentMonthKey;

      return {
        bill,
        dueDateKey,
        daysUntilDue: diffDays,
        isOverdue: !isPaidThisMonth && diffDays < 0,
        isPaidThisMonth
      };
    })
    .sort((a, b) => Number(a.isPaidThisMonth) - Number(b.isPaidThisMonth) || a.daysUntilDue - b.daysUntilDue);
}

/**
 * Compute 6-cycle cashflow history for the Laporan trend chart.
 */
export function buildSixCycleTrend(
  allTransactions: Transaction[],
  referenceDateKey: string,
  salaryDay: number
): Array<{ label: string; income: number; outflow: number }> {
  const activeTx = allTransactions.filter((t) => t.deletedAt === null);
  const result: Array<{ label: string; income: number; outflow: number }> = [];

  for (let offset = -5; offset <= 0; offset += 1) {
    const cycle = shiftSalaryCycle(referenceDateKey, salaryDay, offset);
    let income = 0;
    let outflow = 0;
    for (const tx of activeTx) {
      if (tx.dateKey >= cycle.startKey && tx.dateKey <= cycle.endKey) {
        if (tx.type === 'income') income += tx.amount;
        else outflow += tx.amount;
      }
    }
    const shortLabel = formatDateShortIndo(cycle.endKey);
    result.push({ label: shortLabel, income, outflow });
  }

  return result;
}

/**
 * Helper used by recurring service to advance a dateKey by frequency.
 */
export function advanceByFrequency(
  dateKey: string,
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly'
): string {
  if (frequency === 'daily') return addDaysToKey(dateKey, 1);
  if (frequency === 'weekly') return addDaysToKey(dateKey, 7);
  const dt = parseDateKey(dateKey);
  if (frequency === 'monthly') {
    const nextMonth = dt.getMonth() + 1;
    const nextYear = dt.getFullYear() + Math.floor(nextMonth / 12);
    const modMonth = nextMonth % 12;
    const day = clampDay(nextYear, modMonth, dt.getDate());
    return toDateKey(new Date(nextYear, modMonth, day, 12, 0, 0));
  }
  const nextYear = dt.getFullYear() + 1;
  const day = clampDay(nextYear, dt.getMonth(), dt.getDate());
  return toDateKey(new Date(nextYear, dt.getMonth(), day, 12, 0, 0));
}
