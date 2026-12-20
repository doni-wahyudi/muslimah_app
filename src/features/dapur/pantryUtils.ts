import type { PantryItem } from '@/db/types';
import type { StatusTone } from '@/components/ui/StatusTag';
import { parseDateKey, toDateKey } from '@/utils/date';

export interface PantryFreshness {
  status: 'fresh' | 'soon' | 'expired' | 'unknown';
  daysLeft: number | null;
  label: string;
  tone: StatusTone;
}

/**
 * Evaluate kitchen item freshness against todayKey.
 * Items with <= 2 days left trigger a 'warn' status so they are cooked before spoiling.
 */
export function getPantryFreshness(
  expiredDate: string | null,
  todayKey: string = toDateKey()
): PantryFreshness {
  if (!expiredDate) {
    return { status: 'unknown', daysLeft: null, label: 'Tanpa tanggal', tone: 'soon' };
  }

  const today = parseDateKey(todayKey);
  const exp = parseDateKey(expiredDate);
  const daysLeft = Math.round((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (daysLeft < 0) {
    return {
      status: 'expired',
      daysLeft,
      label: `Lewat ${Math.abs(daysLeft)} hr`,
      tone: 'over'
    };
  }
  if (daysLeft === 0) {
    return { status: 'soon', daysLeft: 0, label: 'Habis hari ini', tone: 'warn' };
  }
  if (daysLeft <= 2) {
    return {
      status: 'soon',
      daysLeft,
      label: `Sisa ${daysLeft} hr`,
      tone: 'warn'
    };
  }
  return {
    status: 'fresh',
    daysLeft,
    label: `Segar (${daysLeft} hr)`,
    tone: 'safe'
  };
}

/**
 * Return pantry items that need immediate attention (expired or <= 2 days remaining, and not empty).
 */
export function getUrgentPantryItems(
  items: PantryItem[],
  todayKey: string = toDateKey()
): Array<{ item: PantryItem; freshness: PantryFreshness }> {
  return items
    .filter((i) => i.deletedAt === null && i.fraction !== 'empty')
    .map((item) => ({ item, freshness: getPantryFreshness(item.expiredDate, todayKey) }))
    .filter(({ freshness }) => freshness.status === 'expired' || freshness.status === 'soon')
    .sort((a, b) => (a.freshness.daysLeft ?? 999) - (b.freshness.daysLeft ?? 999));
}
