export interface ZakatMaalResult {
  netWealth: number;
  nisabAmount: number;
  isObligatory: boolean;
  zakatDue: number;
}

/**
 * Calculate Zakat Maal (2.5%) based on the 85-gram gold nisab threshold.
 */
export function calculateZakatMaal(
  totalWealth: number,
  shortTermDebt: number,
  goldPricePerGram: number
): ZakatMaalResult {
  const safeWealth = Math.max(0, Number.isFinite(totalWealth) ? totalWealth : 0);
  const safeDebt = Math.max(0, Number.isFinite(shortTermDebt) ? shortTermDebt : 0);
  const safeGold = Math.max(0, Number.isFinite(goldPricePerGram) ? goldPricePerGram : 0);

  const netWealth = Math.max(0, safeWealth - safeDebt);
  const nisabAmount = Math.round(safeGold * 85);
  const isObligatory = nisabAmount > 0 && netWealth >= nisabAmount;
  const zakatDue = isObligatory ? Math.round(netWealth * 0.025) : 0;

  return {
    netWealth,
    nisabAmount,
    isObligatory,
    zakatDue
  };
}

export interface ZakatFitrahResult {
  peopleCount: number;
  riceKgTotal: number;
  cashTotal: number;
}

/**
 * Calculate Zakat Fitrah (standard 2.5 kg rice per person or editable cash equivalent).
 */
export function calculateZakatFitrah(
  peopleCount: number,
  cashPerPerson: number,
  riceKgPerPerson = 2.5
): ZakatFitrahResult {
  const safePeople = Math.max(1, Math.floor(Number.isFinite(peopleCount) ? peopleCount : 1));
  const safeCash = Math.max(0, Number.isFinite(cashPerPerson) ? cashPerPerson : 0);

  return {
    peopleCount: safePeople,
    riceKgTotal: Number((safePeople * riceKgPerPerson).toFixed(1)),
    cashTotal: Math.round(safePeople * safeCash)
  };
}
