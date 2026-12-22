import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from '@phosphor-icons/react';
import { db } from '@/db/db';
import { Button } from '@/components/ui/Button';
import { useUiStore } from '@/stores/useUiStore';
import { toDateKey } from '@/utils/date';
import { RutinitasTab } from './RutinitasTab';
import { MingguanTab } from './MingguanTab';
import { KalenderTab } from './KalenderTab';
import { FokusTab } from './FokusTab';

type RencanaSubTab = 'rutinitas' | 'mingguan' | 'kalender' | 'fokus';

const SUBTABS: Array<{ id: RencanaSubTab; label: string }> = [
  { id: 'rutinitas', label: 'Rutinitas Waktu Sholat' },
  { id: 'mingguan', label: 'Pekan Ini' },
  { id: 'kalender', label: 'Kalender Hijriah' },
  { id: 'fokus', label: 'Timer Fokus' }
];

export function RencanaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: RencanaSubTab =
    rawTab === 'mingguan' || rawTab === 'kalender' || rawTab === 'fokus' ? rawTab : 'rutinitas';

  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const todayKey = toDateKey();

  const routines = useLiveQuery(() =>
    db.dailyRoutines.filter((r) => r.deletedAt === null && r.isActive).toArray()
  );
  const todayLogs = useLiveQuery(
    () =>
      db.routineLogs
        .where('dateKey')
        .equals(todayKey)
        .filter((l) => l.deletedAt === null && l.completed)
        .toArray(),
    [todayKey]
  );

  const totalCount = routines?.length ?? 0;
  const doneCount = todayLogs?.length ?? 0;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="safa-h1">Rencana &amp; Ibadah</h1>
          <p className="mb-0 mt-1 text-[0.84rem] text-[var(--ink-muted)]">
            {activeTab === 'kalender'
              ? 'Penanda puasa sunnah, Ramadan, dan tanggal penting Hijriah'
              : totalCount > 0
                ? `${doneCount} dari ${totalCount} rutinitas hari ini selesai`
                : 'Susun rutinitas harian dan prioritas pekan Anda'}
          </p>
        </div>

        {activeTab !== 'kalender' && (
          <Button
            variant="primary"
            onClick={() => openQuickAdd(activeTab === 'rutinitas' ? 'rutinitas' : 'tugas')}
          >
            <Plus size={18} weight="bold" aria-hidden="true" />
            <span>{activeTab === 'rutinitas' ? 'Tambah Rutinitas' : 'Tambah Tugas'}</span>
          </Button>
        )}
      </div>

      <div
        role="tablist"
        aria-label="Bagian modul Rencana"
        className="mb-4 hidden gap-2 overflow-x-auto pb-1 sm:flex lg:hidden"
      >
        {SUBTABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setSearchParams(tab.id === 'rutinitas' ? {} : { tab: tab.id })}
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
        {activeTab === 'rutinitas' && <RutinitasTab />}
        {activeTab === 'mingguan' && <MingguanTab />}
        {activeTab === 'kalender' && <KalenderTab />}
        {activeTab === 'fokus' && <FokusTab />}
      </div>
    </div>
  );
}
