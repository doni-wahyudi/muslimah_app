import type { HafalanItem, KhatamPlan } from '@/db/types';
import { addDaysToKey, inclusiveDaysBetween, toDateKey } from '@/utils/date';

export interface KhatamMetrics {
  remainingPages: number;
  percent: number;
  pagesPerDay: number;
  pagesPerPrayer: number;
  estimatedEndDate: string;
}

/**
 * Compute daily and per-sholat reading pace for a Khatam Al-Qur'an plan (604 pages standard Mushaf).
 */
export function calculateKhatamMetrics(plan: KhatamPlan): KhatamMetrics {
  const totalPages = Math.max(1, plan.totalPages);
  const pagesRead = Math.min(totalPages, Math.max(0, plan.pagesRead));
  const remainingPages = Math.max(0, totalPages - pagesRead);
  const targetDays = Math.max(1, plan.targetDays);
  const percent = Math.min(100, Math.round((pagesRead / totalPages) * 100));
  const pagesPerDay = Math.ceil(totalPages / targetDays);
  const pagesPerPrayer = Math.max(1, Math.ceil(pagesPerDay / 5));
  const estimatedEndDate = addDaysToKey(plan.startDate, targetDays - 1);

  return {
    remainingPages,
    percent,
    pagesPerDay,
    pagesPerPrayer,
    estimatedEndDate
  };
}

/**
 * Determine whether a memorized surah is due for Muraja'ah review (> 7 days since last review).
 */
export function isHafalanDueForReview(
  item: HafalanItem,
  todayKey: string = toDateKey(),
  thresholdDays = 7
): boolean {
  if (item.status === 'perlu_ulang') return true;
  if (item.lastReviewedDate >= todayKey) return false;
  const elapsed = inclusiveDaysBetween(item.lastReviewedDate, todayKey) - 1;
  return elapsed >= thresholdDays;
}
