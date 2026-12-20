import { lazy, Suspense, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CaretLeft, CaretRight, ChartBar, Eye, EyeSlash, Plus } from '@phosphor-icons/react';
import { db } from '@/db/db';
import { DEFAULT_PREFERENCES } from '@/db/seed';
import { Button } from '@/components/ui/Button';
import { LoadingSkeleton } from '@/components/ui/StateViews';
import { useUiStore } from '@/stores/useUiStore';
import { toDateKey } from '@/utils/date';
import { shiftSalaryCycle } from './financeMath';
import { RingkasanTab } from './RingkasanTab';
import { TransaksiTab } from './TransaksiTab';
import { DompetTab } from './DompetTab';
import { UtangTab } from './UtangTab';
import { ZakatTab } from './ZakatTab';

const LaporanTab = lazy(() =>
  import('./LaporanTab').then((m) => ({ default: m.LaporanTab }))
);

type KeuanganTabId = 'ringkasan' | 'transaksi' | 'dompet' | 'utang' | 'zakat' | 'laporan';

const TABS: Array<{ id: KeuanganTabId; label: string }> = [
  { id: 'ringkasan', label: 'Ringkasan' },
  { id: 'transaksi', label: 'Transaksi' },
  { id: 'dompet', label: 'Dompet & Tagihan' },
  { id: 'utang', label: 'Utang (Qardh)' },
  { id: 'zakat', label: 'Zakat & Sedekah' },
  { id: 'laporan', label: 'Laporan' }
];

export function KeuanganPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: KeuanganTabId =
    rawTab === 'transaksi' ||
    rawTab === 'dompet' ||
    rawTab === 'utang' ||
    rawTab === 'zakat' ||
    rawTab === 'laporan'
      ? rawTab
      : 'ringkasan';

  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const hideBalances = useUiStore((s) => s.hideBalances);
  const setHideBalances = useUiStore((s) => s.setHideBalances);
  const pushToast = useUiStore((s) => s.pushToast);
  const [cycleOffset, setCycleOffset] = useState(0);
  const todayKey = toDateKey();

  const prefs = useLiveQuery(() => db.preferences.get('profile'));
  const wallets = useLiveQuery(() =>
    db.wallets.filter((w) => w.deletedAt === null).sortBy('orderIndex')
  );
  const categories = useLiveQuery(() =>
    db.categories.filter((c) => c.deletedAt === null).sortBy('orderIndex')
  );
  const allTransactions = useLiveQuery(() =>
    db.transactions.filter((t) => t.deletedAt === null).toArray()
  );
  const transfers = useLiveQuery(() =>
    db.walletTransfers.filter((t) => t.deletedAt === null).toArray()
  );
  const bills = useLiveQuery(() =>
    db.billReminders.filter((b) => b.deletedAt === null && b.isActive).toArray()
  );
  const recurringRules = useLiveQuery(() =>
    db.recurringRules.filter((r) => r.deletedAt === null && r.isActive).toArray()
  );
  const savingsGoals = useLiveQuery(() =>
    db.savingsGoals.filter((g) => g.deletedAt === null).toArray()
  );
  const debts = useLiveQuery(() => db.debts.filter((d) => d.deletedAt === null).toArray());
  const zakatRecords = useLiveQuery(() =>
    db.zakatRecords.filter((z) => z.deletedAt === null).reverse().sortBy('dateKey')
  );
  const templates = useLiveQuery(() =>
    db.quickTemplates.filter((t) => t.deletedAt === null).toArray()
  );

  const isLoading =
    wallets === undefined ||
    categories === undefined ||
    allTransactions === undefined ||
    transfers === undefined ||
    bills === undefined ||
    recurringRules === undefined ||
    savingsGoals === undefined ||
    debts === undefined ||
    zakatRecords === undefined ||
    templates === undefined;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <LoadingSkeleton label="Memuat catatan dompet, anggaran, dan transaksi dari perangkat..." />
        <LoadingSkeleton label="Menghitung siklus tanggal gajian..." />
      </div>
    );
  }

  const salaryDay = (prefs ?? DEFAULT_PREFERENCES).salaryDay;
  const activeCycle = shiftSalaryCycle(todayKey, salaryDay, cycleOffset);
  const cycleTransactions = allTransactions.filter(
    (t) => t.dateKey >= activeCycle.startKey && t.dateKey <= activeCycle.endKey
  );

  const setTab = (id: KeuanganTabId) => {
    setSearchParams(id === 'ringkasan' ? {} : { tab: id });
  };

  const handleTogglePrivacy = async () => {
    const next = !hideBalances;
    setHideBalances(next);
    await db.preferences.update('profile', { hideBalances: next, updatedAt: Date.now() });
    pushToast(
      next ? 'Nominal keuangan disembunyikan untuk privasi.' : 'Nominal keuangan ditampilkan kembali.'
    );
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="safa-h1">Keuangan</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCycleOffset((o) => o - 1)}
              aria-label="Siklus gajian sebelumnya"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[var(--r-tag)] border border-[var(--border-soft)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
            >
              <CaretLeft size={16} aria-hidden="true" />
            </button>
            <span className="text-[0.84rem] font-medium text-[var(--ink-muted)]">
              Siklus: <strong className="text-[var(--ink-primary)]">{activeCycle.label}</strong>
            </span>
            <button
              type="button"
              onClick={() => setCycleOffset((o) => o + 1)}
              disabled={cycleOffset >= 0}
              aria-label="Siklus gajian berikutnya"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[var(--r-tag)] border border-[var(--border-soft)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
            >
              <CaretRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleTogglePrivacy()}
            aria-pressed={hideBalances}
            aria-label={hideBalances ? 'Tampilkan nominal keuangan' : 'Sembunyikan nominal keuangan'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-btn)] border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-muted)] hover:border-[var(--border-control)] hover:text-[var(--ink-primary)]"
          >
            {hideBalances ? <EyeSlash size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
          <Button
            variant="secondary"
            onClick={() => setTab('laporan')}
            className="sm:hidden"
          >
            <ChartBar size={17} aria-hidden="true" />
            <span>Laporan</span>
          </Button>
          <Button variant="primary" onClick={() => openQuickAdd('transaksi', 'expense')}>
            <Plus size={18} weight="bold" aria-hidden="true" />
            <span>Catat Transaksi</span>
          </Button>
        </div>
      </div>

      {/* Tablet-only sub-tabs (Mobile uses BottomNav; Desktop lg+ uses SideNav) */}
      <div
        role="tablist"
        aria-label="Bagian modul Keuangan"
        className="mb-4 hidden gap-2 overflow-x-auto pb-1 sm:flex lg:hidden"
      >
        {TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(tab.id)}
              className={[
                'min-h-[44px] shrink-0 whitespace-nowrap rounded-[var(--r-input)] border px-3.5 py-2 text-sm font-semibold transition-colors',
                selected
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]'
              ].join(' ')}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {activeTab === 'ringkasan' && (
          <RingkasanTab
            cycle={activeCycle}
            wallets={wallets}
            categories={categories}
            allTransactions={allTransactions}
            cycleTransactions={cycleTransactions}
            transfers={transfers}
            bills={bills}
            onOpenAllTransactions={() => setTab('transaksi')}
          />
        )}

        {activeTab === 'transaksi' && (
          <TransaksiTab
            cycleTransactions={cycleTransactions}
            categories={categories}
            wallets={wallets}
            templates={templates}
          />
        )}

        {activeTab === 'dompet' && (
          <DompetTab
            wallets={wallets}
            categories={categories}
            allTransactions={allTransactions}
            transfers={transfers}
            bills={bills}
            recurringRules={recurringRules}
            savingsGoals={savingsGoals}
          />
        )}

        {activeTab === 'utang' && (
          <UtangTab debts={debts} wallets={wallets} categories={categories} />
        )}

        {activeTab === 'zakat' && (
          <ZakatTab
            cycleTransactions={cycleTransactions}
            zakatRecords={zakatRecords}
            categories={categories}
            wallets={wallets}
          />
        )}

        {activeTab === 'laporan' && (
          <Suspense fallback={<LoadingSkeleton label="Menyiapkan grafik laporan keuangan..." />}>
            <LaporanTab
              cycle={activeCycle}
              salaryDay={salaryDay}
              referenceDateKey={todayKey}
              cycleTransactions={cycleTransactions}
              allTransactions={allTransactions}
              categories={categories}
              wallets={wallets}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}
