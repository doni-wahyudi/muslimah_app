import type { ArisanGroup, BusinessEntry } from '@/db/types';

export interface BusinessSummary {
  totalSales: number;
  totalCost: number;
  netProfit: number;
  estimatedTradeZakat: number;
}

/**
 * Compute Kas Usaha Rumahan totals and estimate 2.5% Zakat Perdagangan if net profit meets 85g gold nisab.
 */
export function calculateBusinessSummary(
  entries: BusinessEntry[],
  goldPricePerGram = 1550000
): BusinessSummary {
  let totalSales = 0;
  let totalCost = 0;

  for (const e of entries) {
    if (e.deletedAt !== null) continue;
    if (e.type === 'sale') totalSales += e.amount;
    else totalCost += e.amount;
  }

  const netProfit = totalSales - totalCost;
  const nisab = goldPricePerGram * 85;
  const estimatedTradeZakat = netProfit >= nisab ? Math.round(netProfit * 0.025) : 0;

  return { totalSales, totalCost, netProfit, estimatedTradeZakat };
}

export interface ArisanRoundStats {
  paidCount: number;
  totalMembers: number;
  collectedAmount: number;
  targetAmount: number;
}

export function getArisanRoundStats(group: ArisanGroup): ArisanRoundStats {
  const totalMembers = group.members.length;
  const paidCount = group.members.filter((m) => m.paidCurrentRound).length;
  return {
    paidCount,
    totalMembers,
    collectedAmount: paidCount * group.contributionAmount,
    targetAmount: totalMembers * group.contributionAmount
  };
}
