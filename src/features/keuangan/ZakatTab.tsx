import { useState } from 'react';
import { Heart } from '@phosphor-icons/react';
import { MizanScaleIcon } from '@/components/icons/SafaIcons';
import { EditorialIllustration } from '@/components/ui/EditorialIllustration';
import { db } from '@/db/db';
import type { FinanceCategory, Transaction, Wallet, ZakatRecord } from '@/db/types';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { useUiStore } from '@/stores/useUiStore';
import { formatRupiah } from '@/utils/currency';
import { formatDateShortIndo, toDateKey } from '@/utils/date';
import { createId } from '@/utils/id';
import { calculateZakatFitrah, calculateZakatMaal } from '@/utils/zakat';
import { assetUrl } from '@/utils/asset';

interface ZakatTabProps {
  cycleTransactions: Transaction[];
  zakatRecords: ZakatRecord[];
  categories: FinanceCategory[];
  wallets: Wallet[];
}

export function ZakatTab({
  cycleTransactions,
  zakatRecords,
  categories,
  wallets
}: ZakatTabProps) {
  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const pushToast = useUiStore((s) => s.pushToast);

  // Zakat Maal state
  const [wealthRaw, setWealthRaw] = useState('');
  const [shortDebtRaw, setShortDebtRaw] = useState('0');
  const [goldPriceRaw, setGoldPriceRaw] = useState('1550000');
  const [selectedWalletId, setSelectedWalletId] = useState(wallets[0]?.id ?? '');

  // Zakat Fitrah state
  const [peopleRaw, setPeopleRaw] = useState('1');
  const [fitrahCashRaw, setFitrahCashRaw] = useState('45000');

  const maal = calculateZakatMaal(
    Number(wealthRaw) || 0,
    Number(shortDebtRaw) || 0,
    Number(goldPriceRaw) || 0
  );
  const fitrah = calculateZakatFitrah(Number(peopleRaw) || 1, Number(fitrahCashRaw) || 0);

  const sedekahCycleTotal = cycleTransactions
    .filter((t) => t.type === 'sedekah')
    .reduce((sum, t) => sum + t.amount, 0);

  const zakatCatId =
    categories.find((c) => c.name.toLowerCase().includes('zakat'))?.id ??
    categories.find((c) => c.type === 'expense')?.id ??
    '';

  const recordZakatDisbursement = async (
    kind: 'maal' | 'fitrah',
    amount: number,
    basisDetail: string
  ) => {
    if (amount <= 0) return;
    const now = Date.now();
    const todayKey = toDateKey();
    const txId = createId();

    await db.transaction('rw', db.zakatRecords, db.transactions, async () => {
      await db.transactions.add({
        id: txId,
        type: 'sedekah',
        amount,
        categoryId: zakatCatId,
        walletId: selectedWalletId || wallets[0]?.id || '',
        dateKey: todayKey,
        note: kind === 'maal' ? 'Penyaluran Zakat Maal' : 'Penyaluran Zakat Fitrah',
        tags: ['zakat', kind],
        splitGroupId: null,
        recurringRuleId: null,
        debtId: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });

      await db.zakatRecords.add({
        id: createId(),
        kind,
        dateKey: todayKey,
        amount,
        basisDetail,
        transactionId: txId,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });
    });

    pushToast(
      `Penyaluran ${kind === 'maal' ? 'Zakat Maal' : 'Zakat Fitrah'} (${formatRupiah(amount)}) berhasil dicatat.`,
      'success'
    );
  };

  return (
    <div className="safa-page-enter space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        {/* Kalkulator Zakat Maal */}
        <PaperCard>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display m-0 inline-flex items-center gap-2 text-[1.08rem] font-semibold">
              <MizanScaleIcon size={20} className="text-[var(--sage)]" />
              <span>Kalkulator Zakat Maal</span>
            </h2>
            <StatusTag tone="safe" showIcon={false}>
              Nisab 85 gr emas
            </StatusTag>
          </div>

          <FormField
            id="zakat-wealth"
            label="Total harta simpanan mencapai haul 1 tahun (Rp)"
            hint="Tabungan, deposito syariah, emas simpanan, atau dana investasi bersih."
          >
            <input
              id="zakat-wealth"
              type="number"
              inputMode="numeric"
              min="0"
              step="100000"
              className={INPUT_CLASS}
              value={wealthRaw}
              onChange={(e) => setWealthRaw(e.target.value)}
              placeholder="Masukkan nominal harta Anda"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="zakat-debt" label="Utang jatuh tempo saat ini (Rp)">
              <input
                id="zakat-debt"
                type="number"
                inputMode="numeric"
                min="0"
                step="50000"
                className={INPUT_CLASS}
                value={shortDebtRaw}
                onChange={(e) => setShortDebtRaw(e.target.value)}
              />
            </FormField>
            <FormField
              id="zakat-gold"
              label="Harga emas per gram (Rp)"
              hint="Sesuaikan dengan harga emas terbaru."
            >
              <input
                id="zakat-gold"
                type="number"
                inputMode="numeric"
                min="100000"
                step="10000"
                className={INPUT_CLASS}
                value={goldPriceRaw}
                onChange={(e) => setGoldPriceRaw(e.target.value)}
              />
            </FormField>
          </div>

          <div
            aria-live="polite"
            className="mb-3 rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5"
          >
            <span className="tabular block text-xs text-[var(--ink-muted)]">
              Harta bersih: {formatRupiah(maal.netWealth)} &middot; Nisab 85 gr:{' '}
              {formatRupiah(maal.nisabAmount)}
            </span>
            <strong
              className={[
                'tabular mt-1 block text-base',
                maal.isObligatory ? 'text-[var(--sage)]' : 'text-[var(--ink-primary)]'
              ].join(' ')}
            >
              {maal.isObligatory
                ? `Wajib Zakat Maal (2,5%): ${formatRupiah(maal.zakatDue)}`
                : 'Belum mencapai nisab (belum wajib zakat maal)'}
            </strong>
          </div>

          {maal.isObligatory && (
            <div className="space-y-3">
              <FormField id="zakat-wallet" label="Catat penyaluran dari dompet">
                <select
                  id="zakat-wallet"
                  className={INPUT_CLASS}
                  value={selectedWalletId}
                  onChange={(e) => setSelectedWalletId(e.target.value)}
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <Button
                variant="primary"
                fullWidth
                onClick={() =>
                  void recordZakatDisbursement(
                    'maal',
                    maal.zakatDue,
                    `Harta bersih ${formatRupiah(maal.netWealth)}, harga emas ${formatRupiah(Number(goldPriceRaw) || 0)}/gr`
                  )
                }
              >
                Catat Penyaluran Zakat Maal
              </Button>
            </div>
          )}
        </PaperCard>

        {/* Kalkulator Zakat Fitrah + Sedekah */}
        <div className="space-y-4">
          <PaperCard>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display m-0 text-[1.08rem] font-semibold">
                Kalkulator Zakat Fitrah
              </h2>
              <StatusTag tone="safe" showIcon={false}>
                2,5 kg / jiwa
              </StatusTag>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField id="fitrah-people" label="Jumlah anggota keluarga (jiwa)">
                <input
                  id="fitrah-people"
                  type="number"
                  min="1"
                  className={INPUT_CLASS}
                  value={peopleRaw}
                  onChange={(e) => setPeopleRaw(e.target.value)}
                />
              </FormField>
              <FormField
                id="fitrah-cash"
                label="Nominal uang per jiwa (Rp)"
                hint="Sesuaikan ketetapan BAZNAS daerah Anda."
              >
                <input
                  id="fitrah-cash"
                  type="number"
                  min="0"
                  step="1000"
                  className={INPUT_CLASS}
                  value={fitrahCashRaw}
                  onChange={(e) => setFitrahCashRaw(e.target.value)}
                />
              </FormField>
            </div>

            <div className="mb-3 rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
              <span className="tabular block text-xs text-[var(--ink-muted)]">
                Setara beras: <strong>{fitrah.riceKgTotal} kg</strong> untuk {fitrah.peopleCount}{' '}
                jiwa
              </span>
              <strong className="tabular mt-1 block text-base text-[var(--sage)]">
                Total Zakat Fitrah: {formatRupiah(fitrah.cashTotal)}
              </strong>
            </div>

            <Button
              variant="secondary"
              fullWidth
              disabled={fitrah.cashTotal <= 0}
              onClick={() =>
                void recordZakatDisbursement(
                  'fitrah',
                  fitrah.cashTotal,
                  `${fitrah.peopleCount} jiwa (${fitrah.riceKgTotal} kg beras)`
                )
              }
            >
              Catat Penyaluran Zakat Fitrah
            </Button>
          </PaperCard>

          <PaperCard>
            <div className="mb-3 grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_140px]">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h2 className="font-display m-0 text-[1.08rem] font-semibold">
                    Sedekah &amp; Infaq Siklus Ini
                  </h2>
                  <StatusTag tone="safe">Pribadi</StatusTag>
                </div>
                <p className="safa-figure mb-2 mt-1">{formatRupiah(sedekahCycleTotal)}</p>
                <p className="mb-0 mt-0 text-xs text-[var(--ink-muted)]">
                  Catatan sedekah hanya tersimpan pribadi di perangkat Anda sebagai pengingat syukur.
                </p>
              </div>
              <EditorialIllustration
                src={assetUrl('illustrations/keuangan-amanah.webp')}
                alt="Ilustrasi anime buku catatan keuangan, timbangan mizan, dan amplop sedekah"
                width={680}
                height={528}
                className="mx-auto max-w-[155px]"
              />
            </div>
            <Button variant="primary" onClick={() => openQuickAdd('transaksi', 'sedekah')}>
              <Heart size={17} aria-hidden="true" />
              <span>Catat Sedekah Sekarang</span>
            </Button>
          </PaperCard>
        </div>
      </div>

      {/* Zakat History */}
      {zakatRecords.length > 0 && (
        <PaperCard>
          <h2 className="font-display mb-2.5 mt-0 text-[1.08rem] font-semibold">
            Riwayat Penyaluran Zakat
          </h2>
          <ul className="ruled-list">
            {zakatRecords.map((rec) => (
              <li
                key={rec.id}
                className="ruled-item flex items-center justify-between gap-2 py-2.5"
              >
                <div>
                  <span className="block font-semibold">
                    {rec.kind === 'maal' ? 'Zakat Maal' : 'Zakat Fitrah'}
                  </span>
                  <span className="block text-xs text-[var(--ink-muted)]">
                    {formatDateShortIndo(rec.dateKey)} &middot; {rec.basisDetail}
                  </span>
                </div>
                <strong className="tabular text-sm text-[var(--sage)]">
                  {formatRupiah(rec.amount)}
                </strong>
              </li>
            ))}
          </ul>
        </PaperCard>
      )}
    </div>
  );
}
