import { useRef, useState, type ChangeEvent } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { DownloadSimple, UploadSimple } from '@phosphor-icons/react';
import type { FinanceCategory, Transaction, Wallet } from '@/db/types';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/StateViews';
import { useUiStore } from '@/stores/useUiStore';
import { formatRupiah } from '@/utils/currency';
import {
  buildTransactionsCsv,
  exportFinanceJson,
  importFinanceJson,
  triggerFileDownload
} from '@/utils/exportImport';
import { buildSixCycleTrend, type SalaryCycle } from './financeMath';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

interface LaporanTabProps {
  cycle: SalaryCycle;
  salaryDay: number;
  referenceDateKey: string;
  cycleTransactions: Transaction[];
  allTransactions: Transaction[];
  categories: FinanceCategory[];
  wallets: Wallet[];
}

const EARTHY_CHART_PALETTE = [
  '#B04A2F',
  '#3F634F',
  '#8F5B12',
  '#6E4C3E',
  '#5A7A68',
  '#C87B5A',
  '#7D6B5D'
];

export function LaporanTab({
  cycle,
  salaryDay,
  referenceDateKey,
  cycleTransactions,
  allTransactions,
  categories,
  wallets
}: LaporanTabProps) {
  const theme = useUiStore((s) => s.theme);
  const pushToast = useUiStore((s) => s.pushToast);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const catMap = new Map(categories.map((c) => [c.id, c.name]));

  // Aggregate cycle spending by category
  const spendingByCat = new Map<string, number>();
  for (const tx of cycleTransactions) {
    if (tx.type === 'income') continue;
    spendingByCat.set(tx.categoryId, (spendingByCat.get(tx.categoryId) ?? 0) + tx.amount);
  }
  const sortedSpending = Array.from(spendingByCat.entries())
    .map(([catId, amount]) => ({ name: catMap.get(catId) ?? 'Lainnya', amount }))
    .sort((a, b) => b.amount - a.amount);

  const totalOutflow = sortedSpending.reduce((sum, item) => sum + item.amount, 0);
  const sixCycleTrend = buildSixCycleTrend(allTransactions, referenceDateKey, salaryDay);
  const hasAnyTrendData = sixCycleTrend.some((c) => c.income > 0 || c.outflow > 0);

  const textColor = theme === 'dark' ? '#F2ECE3' : '#2A241E';
  const gridColor = theme === 'dark' ? '#332D27' : '#E4DDD0';

  const handleExportCsv = () => {
    const csv = buildTransactionsCsv(allTransactions, categories, wallets);
    triggerFileDownload(`safa-transaksi-${cycle.cycleKey}.csv`, csv, 'text/csv;charset=utf-8');
    pushToast('Berkas CSV transaksi berhasil diunduh.', 'success');
  };

  const handleExportJson = async () => {
    const json = await exportFinanceJson();
    triggerFileDownload(
      `safa-cadangan-keuangan-${cycle.cycleKey}.json`,
      json,
      'application/json;charset=utf-8'
    );
    pushToast('Cadangan penuh JSON berhasil diunduh.', 'success');
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const result = await importFinanceJson(text);
      pushToast(
        `Cadangan berhasil dipulihkan (${result.restoredTransactions} transaksi).`,
        'success'
      );
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Gagal membaca berkas cadangan.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        {/* Question-driven Chart 1 */}
        <PaperCard>
          <h2 className="font-display mb-1 mt-0 text-[1.08rem] font-semibold">
            Ke mana pengeluaran terbesar siklus ini?
          </h2>
          <p className="mb-4 mt-0 text-xs text-[var(--ink-muted)]">{cycle.label}</p>

          {sortedSpending.length === 0 ? (
            <EmptyState
              title="Belum ada pengeluaran untuk dianalisis"
              description="Catat pengeluaran pada siklus ini untuk melihat porsi belanja per pos."
            />
          ) : (
            <>
              <div className="mx-auto mb-4 max-w-[260px]">
                <Doughnut
                  data={{
                    labels: sortedSpending.map((s) => s.name),
                    datasets: [
                      {
                        data: sortedSpending.map((s) => s.amount),
                        backgroundColor: sortedSpending.map(
                          (_, idx) => EARTHY_CHART_PALETTE[idx % EARTHY_CHART_PALETTE.length]
                        ),
                        borderColor: theme === 'dark' ? '#221E1A' : '#FFFDF9',
                        borderWidth: 2
                      }
                    ]
                  }}
                  options={{
                    plugins: {
                      legend: { display: false }
                    }
                  }}
                />
              </div>

              {/* Accessible breakdown table for exact reading */}
              <ul className="ruled-list">
                {sortedSpending.map((row, idx) => {
                  const pct = totalOutflow > 0 ? Math.round((row.amount / totalOutflow) * 100) : 0;
                  return (
                    <li
                      key={row.name}
                      className="ruled-item flex items-center justify-between gap-2 py-2 text-sm"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="inline-block h-3 w-3 shrink-0 rounded-sm"
                          style={{
                            backgroundColor:
                              EARTHY_CHART_PALETTE[idx % EARTHY_CHART_PALETTE.length]
                          }}
                        />
                        <span>{row.name}</span>
                      </span>
                      <span className="tabular font-semibold">
                        {formatRupiah(row.amount)}{' '}
                        <span className="text-xs font-normal text-[var(--ink-muted)]">({pct}%)</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </PaperCard>

        {/* Question-driven Chart 2 */}
        <PaperCard>
          <h2 className="font-display mb-1 mt-0 text-[1.08rem] font-semibold">
            Bagaimana arus kas 6 siklus terakhir?
          </h2>
          <p className="mb-4 mt-0 text-xs text-[var(--ink-muted)]">
            Perbandingan pemasukan (hijau sage) dan pengeluaran (terakota)
          </p>

          {!hasAnyTrendData ? (
            <EmptyState
              title="Belum ada riwayat arus kas"
              description="Grafik 6 siklus terakhir akan terisi otomatis seiring pencatatan pemasukan dan pengeluaran."
            />
          ) : (
            <div className="h-[260px]">
              <Bar
                data={{
                  labels: sixCycleTrend.map((c) => c.label),
                  datasets: [
                    {
                      label: 'Pemasukan',
                      data: sixCycleTrend.map((c) => c.income),
                      backgroundColor: theme === 'dark' ? '#8BB89E' : '#3F634F',
                      borderRadius: 4
                    },
                    {
                      label: 'Pengeluaran & Sedekah',
                      data: sixCycleTrend.map((c) => c.outflow),
                      backgroundColor: theme === 'dark' ? '#E27D60' : '#B04A2F',
                      borderRadius: 4
                    }
                  ]
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      labels: { color: textColor }
                    }
                  },
                  scales: {
                    x: {
                      ticks: { color: textColor },
                      grid: { color: gridColor }
                    },
                    y: {
                      ticks: { color: textColor },
                      grid: { color: gridColor }
                    }
                  }
                }}
              />
            </div>
          )}
        </PaperCard>
      </div>

      {/* Export & Backup Panel */}
      <PaperCard>
        <h2 className="font-display mb-1 mt-0 text-[1.08rem] font-semibold">
          Ekspor &amp; Cadangan Data Lokal
        </h2>
        <p className="mb-4 mt-0 text-sm text-[var(--ink-muted)]">
          Seluruh catatan tersimpan di perangkat Anda. Unduh berkas CSV untuk dibuka di Excel atau
          cadangan JSON untuk dipulihkan kapan saja.
        </p>

        <div className="flex flex-wrap gap-2.5">
          <Button variant="secondary" onClick={handleExportCsv}>
            <DownloadSimple size={18} aria-hidden="true" />
            <span>Unduh CSV Transaksi</span>
          </Button>
          <Button variant="secondary" onClick={() => void handleExportJson()}>
            <DownloadSimple size={18} aria-hidden="true" />
            <span>Unduh Cadangan JSON</span>
          </Button>
          <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
            <UploadSimple size={18} aria-hidden="true" />
            <span>Pulihkan dari JSON</span>
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportJson(e)}
            className="sr-only"
            aria-label="Pilih berkas cadangan JSON Safa"
          />
        </div>

        {importError && (
          <p role="alert" className="mb-0 mt-3 text-sm font-semibold text-[var(--danger)]">
            {importError}
          </p>
        )}
      </PaperCard>
    </div>
  );
}
