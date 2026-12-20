import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle, Eye, EyeSlash, Plus, Trash, UserPlus } from '@phosphor-icons/react';
import { EditorialIllustration } from '@/components/ui/EditorialIllustration';
import { assetUrl } from '@/utils/asset';
import { db } from '@/db/db';
import type {
  ArisanGroup,
  BusinessEntryType,
  BusinessOrder,
  BusinessOrderStatus
} from '@/db/types';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { ModalSheet } from '@/components/ui/ModalSheet';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { EmptyState, LoadingSkeleton } from '@/components/ui/StateViews';
import { AnimatedCheck } from '@/components/ui/AnimatedCheck';
import { useUiStore } from '@/stores/useUiStore';
import { createId } from '@/utils/id';
import { formatRupiah, formatRupiahDiscreet } from '@/utils/currency';
import { formatDateShortIndo, toDateKey } from '@/utils/date';
import { calculateBusinessSummary, getArisanRoundStats } from './usahaUtils';

export function UsahaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'arisan' ? 'arisan' : 'kas';
  const pushToast = useUiStore((s) => s.pushToast);
  const hideBalances = useUiStore((s) => s.hideBalances);
  const setHideBalances = useUiStore((s) => s.setHideBalances);

  // Modals
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [arisanModalOpen, setArisanModalOpen] = useState(false);
  const [newMemberMap, setNewMemberMap] = useState<Record<string, string>>({});

  // Entry form
  const [eType, setEType] = useState<BusinessEntryType>('sale');
  const [eTitle, setETitle] = useState('');
  const [eAmount, setEAmount] = useState('');
  const [eError, setEError] = useState<string | null>(null);

  // Order form
  const [oCustomer, setOCustomer] = useState('');
  const [oItems, setOItems] = useState('');
  const [oTotal, setOTotal] = useState('');
  const [oPaid, setOPaid] = useState('0');
  const [oError, setOError] = useState<string | null>(null);

  // Arisan form
  const [aName, setAName] = useState('');
  const [aKind, setAKind] = useState<'arisan' | 'patungan'>('arisan');
  const [aAmount, setAAmount] = useState('');
  const [aMembersRaw, setAMembersRaw] = useState('');
  const [aError, setAError] = useState<string | null>(null);

  const entries = useLiveQuery(() =>
    db.businessEntries.filter((e) => e.deletedAt === null).reverse().sortBy('dateKey')
  );
  const orders = useLiveQuery(() =>
    db.businessOrders.filter((o) => o.deletedAt === null).toArray()
  );
  const arisanGroups = useLiveQuery(() =>
    db.arisanGroups.filter((g) => g.deletedAt === null).toArray()
  );

  if (entries === undefined || orders === undefined || arisanGroups === undefined) {
    return <LoadingSkeleton label="Memuat kas usaha rumahan dan buku arisan..." />;
  }

  const summary = calculateBusinessSummary(entries);

  const handleAddEntry = async (e: FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(eAmount));
    if (!eTitle.trim() || !amt || amt <= 0) {
      setEError('Tuliskan keterangan dan nominal lebih dari Rp 0.');
      return;
    }
    const now = Date.now();
    await db.businessEntries.add({
      id: createId(),
      type: eType,
      dateKey: toDateKey(),
      amount: amt,
      title: eTitle.trim(),
      note: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setETitle('');
    setEAmount('');
    setEError(null);
    setEntryModalOpen(false);
    pushToast('Catatan kas usaha berhasil disimpan.', 'success');
  };

  const handleAddOrder = async (e: FormEvent) => {
    e.preventDefault();
    const total = Math.round(Number(oTotal));
    const paid = Math.max(0, Math.min(total || 0, Math.round(Number(oPaid) || 0)));
    if (!oCustomer.trim() || !oItems.trim() || !total || total <= 0) {
      setOError('Lengkapi nama pembeli, pesanan, dan total harga.');
      return;
    }
    const status: BusinessOrderStatus =
      paid >= total ? 'lunas' : paid > 0 ? 'dp' : 'belum_bayar';
    const now = Date.now();
    await db.transaction('rw', db.businessOrders, db.businessEntries, async () => {
      await db.businessOrders.add({
        id: createId(),
        customerName: oCustomer.trim(),
        itemSummary: oItems.trim(),
        totalAmount: total,
        paidAmount: paid,
        dueDate: null,
        status,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });
      if (paid > 0) {
        await db.businessEntries.add({
          id: createId(),
          type: 'sale',
          dateKey: toDateKey(),
          amount: paid,
          title: `${status === 'lunas' ? 'Lunas' : 'DP'} pesanan: ${oCustomer.trim()} (${oItems.trim()})`,
          note: null,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          syncStatus: 'local'
        });
      }
    });
    setOCustomer('');
    setOItems('');
    setOTotal('');
    setOPaid('0');
    setOError(null);
    setOrderModalOpen(false);
    pushToast('Pesanan pelanggan berhasil dicatat.', 'success');
  };

  const handleMarkOrderPaid = async (order: BusinessOrder) => {
    const remaining = Math.max(0, order.totalAmount - order.paidAmount);
    const now = Date.now();
    await db.transaction('rw', db.businessOrders, db.businessEntries, async () => {
      await db.businessOrders.update(order.id, {
        paidAmount: order.totalAmount,
        status: 'lunas',
        updatedAt: now,
        syncStatus: 'pending'
      });
      if (remaining > 0) {
        await db.businessEntries.add({
          id: createId(),
          type: 'sale',
          dateKey: toDateKey(),
          amount: remaining,
          title: `Pelunasan pesanan: ${order.customerName} (${order.itemSummary})`,
          note: null,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          syncStatus: 'local'
        });
      }
    });
    pushToast(`Pesanan ${order.customerName} ditandai lunas dan masuk ke Kas Usaha.`, 'success');
  };

  const handleCreateArisan = async (e: FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(aAmount));
    const names = aMembersRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!aName.trim() || !amt || amt <= 0) {
      setAError('Tuliskan nama kelompok dan nominal iuran per orang.');
      return;
    }
    const now = Date.now();
    await db.arisanGroups.add({
      id: createId(),
      name: aName.trim(),
      kind: aKind,
      contributionAmount: amt,
      currentRound: 1,
      currentWinnerName: null,
      members: names.map((n) => ({
        id: createId(),
        name: n,
        paidCurrentRound: false,
        hasWon: false
      })),
      notes: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local'
    });
    setAName('');
    setAAmount('');
    setAMembersRaw('');
    setAError(null);
    setArisanModalOpen(false);
    pushToast('Kelompok arisan/patungan berhasil dibuat.', 'success');
  };

  const handleToggleMemberPaid = async (group: ArisanGroup, memberId: string, paid: boolean) => {
    const nextMembers = group.members.map((m) =>
      m.id === memberId ? { ...m, paidCurrentRound: paid } : m
    );
    await db.arisanGroups.update(group.id, {
      members: nextMembers,
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
  };

  const handleSetWinner = async (group: ArisanGroup, memberId: string) => {
    const winner = group.members.find((m) => m.id === memberId);
    if (!winner) return;
    const nextMembers = group.members.map((m) =>
      m.id === memberId ? { ...m, hasWon: true } : m
    );
    await db.arisanGroups.update(group.id, {
      members: nextMembers,
      currentWinnerName: winner.name,
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
    pushToast(`Giliran putaran ${group.currentRound} dicatat untuk ${winner.name}.`, 'success');
  };

  const handleNextRound = async (group: ArisanGroup) => {
    await db.arisanGroups.update(group.id, {
      currentRound: group.currentRound + 1,
      currentWinnerName: null,
      members: group.members.map((m) => ({ ...m, paidCurrentRound: false })),
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
    pushToast(`Berlanjut ke putaran ke-${group.currentRound + 1}.`, 'success');
  };

  const handleAddMember = async (group: ArisanGroup) => {
    const memberName = (newMemberMap[group.id] ?? '').trim();
    if (!memberName) return;
    await db.arisanGroups.update(group.id, {
      members: [
        ...group.members,
        { id: createId(), name: memberName, paidCurrentRound: false, hasWon: false }
      ],
      updatedAt: Date.now(),
      syncStatus: 'pending'
    });
    setNewMemberMap((prev) => ({ ...prev, [group.id]: '' }));
  };

  const handleTogglePrivacy = async () => {
    const next = !hideBalances;
    setHideBalances(next);
    await db.preferences.update('profile', { hideBalances: next, updatedAt: Date.now() });
    pushToast(
      next ? 'Nominal usaha disembunyikan untuk privasi.' : 'Nominal usaha ditampilkan kembali.'
    );
  };

  return (
    <div className="safa-page-enter space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="safa-h1">Usaha Rumahan &amp; Arisan</h1>
          <p className="mb-0 mt-1 text-[0.84rem] text-[var(--ink-muted)]">
            Pisahkan kas jualan dari uang belanja rumah tangga, serta rapikan buku arisan dan patungan
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleTogglePrivacy()}
          aria-pressed={hideBalances}
          aria-label={hideBalances ? 'Tampilkan nominal usaha' : 'Sembunyikan nominal usaha'}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-btn)] border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-muted)] hover:border-[var(--border-control)] hover:text-[var(--ink-primary)]"
        >
          {hideBalances ? <EyeSlash size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>

      {/* Tablet-only subtabs (Mobile uses BottomNav; Desktop lg+ uses SideNav) */}
      <div
        role="tablist"
        aria-label="Bagian modul Usaha dan Arisan"
        className="hidden gap-2 sm:flex lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'kas'}
          onClick={() => setSearchParams({})}
          className={[
            'min-h-[44px] rounded-[var(--r-input)] border px-4 py-2 text-sm font-semibold',
            activeTab === 'kas'
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
          ].join(' ')}
        >
          Kas Usaha Rumahan
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'arisan'}
          onClick={() => setSearchParams({ tab: 'arisan' })}
          className={[
            'min-h-[44px] rounded-[var(--r-input)] border px-4 py-2 text-sm font-semibold',
            activeTab === 'arisan'
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
          ].join(' ')}
        >
          Buku Arisan &amp; Patungan
        </button>
      </div>

      {activeTab === 'kas' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <PaperCard className="p-4">
              <span className="text-xs text-[var(--ink-muted)]">Total penjualan masuk</span>
              <p className="font-display tabular mb-0 mt-1 text-xl font-semibold text-[var(--sage)]">
                {formatRupiahDiscreet(summary.totalSales, hideBalances)}
              </p>
            </PaperCard>
            <PaperCard className="p-4">
              <span className="text-xs text-[var(--ink-muted)]">Total modal &amp; bahan</span>
              <p className="font-display tabular mb-0 mt-1 text-xl font-semibold text-[var(--danger)]">
                {formatRupiahDiscreet(summary.totalCost, hideBalances)}
              </p>
            </PaperCard>
            <PaperCard className="p-4">
              <span className="text-xs text-[var(--ink-muted)]">Laba bersih kas usaha</span>
              <p className="font-display tabular mb-0 mt-1 text-xl font-semibold">
                {formatRupiahDiscreet(summary.netProfit, hideBalances)}
              </p>
              {summary.estimatedTradeZakat > 0 && (
                <span className="tabular mt-1 block text-xs font-semibold text-[var(--sage)]">
                  Estimasi zakat perdagangan (2,5%):{' '}
                  {formatRupiahDiscreet(summary.estimatedTradeZakat, hideBalances)}
                </span>
              )}
            </PaperCard>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
            {/* Customer Orders */}
            <PaperCard>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display m-0 text-[1.08rem] font-semibold">
                  Pesanan Pelanggan
                </h2>
                <Button variant="primary" onClick={() => setOrderModalOpen(true)}>
                  <Plus size={16} aria-hidden="true" />
                  <span>Pesanan</span>
                </Button>
              </div>

              {orders.length === 0 ? (
                <EmptyState
                  title="Belum ada pesanan tercatat"
                  description="Catat pesanan kue, katering, hijab, atau jastip beserta status DP/Lunas agar tidak ada yang terlewat."
                  actionLabel="Catat Pesanan Pertama"
                  onAction={() => setOrderModalOpen(true)}
                  illustration={
                    <EditorialIllustration
                      src={assetUrl('illustrations/usaha-rumahan.webp')}
                      alt="Ilustrasi paket kue rumahan, toples nastar, lipatan hijab sage, dan buku kas usaha"
                      width={635}
                      height={546}
                    />
                  }
                />
              ) : (
                <ul className="ruled-list">
                  {orders.map((o) => {
                    const sisa = Math.max(0, o.totalAmount - o.paidAmount);
                    return (
                      <li
                        key={o.id}
                        className="ruled-item flex flex-wrap items-center justify-between gap-2 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold">{o.customerName}</span>
                            <StatusTag
                              tone={
                                o.status === 'lunas'
                                  ? 'safe'
                                  : o.status === 'dp'
                                    ? 'warn'
                                    : 'over'
                              }
                              showIcon={false}
                            >
                              {o.status === 'lunas'
                                ? 'Lunas'
                                : o.status === 'dp'
                                  ? 'DP'
                                  : 'Belum Bayar'}
                            </StatusTag>
                          </div>
                          <span className="tabular block text-xs text-[var(--ink-muted)]">
                            {o.itemSummary} &middot; Total {formatRupiah(o.totalAmount)}
                            {sisa > 0 ? ` (Sisa ${formatRupiah(sisa)})` : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {o.status !== 'lunas' && (
                            <Button
                              variant="secondary"
                              onClick={() => void handleMarkOrderPaid(o)}
                            >
                              <CheckCircle size={16} aria-hidden="true" />
                              <span>Lunas</span>
                            </Button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              void db.businessOrders.update(o.id, {
                                deletedAt: Date.now(),
                                updatedAt: Date.now()
                              })
                            }
                            aria-label={`Hapus pesanan ${o.customerName}`}
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                          >
                            <Trash size={16} aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </PaperCard>

            {/* Kas Usaha Ledger */}
            <PaperCard>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display m-0 text-[1.08rem] font-semibold">
                  Mutasi Kas Usaha
                </h2>
                <Button variant="secondary" onClick={() => setEntryModalOpen(true)}>
                  <Plus size={16} aria-hidden="true" />
                  <span>Catat Modal / Jualan</span>
                </Button>
              </div>

              {entries.length === 0 ? (
                <p className="m-0 text-sm text-[var(--ink-muted)]">
                  Belum ada catatan penjualan atau modal bahan. Gunakan tombol di atas untuk mulai
                  mencatat.
                </p>
              ) : (
                <ul className="ruled-list">
                  {entries.slice(0, 10).map((entry) => (
                    <li
                      key={entry.id}
                      className="ruled-item flex items-center justify-between gap-2 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{entry.title}</span>
                        <span className="block text-xs text-[var(--ink-muted)]">
                          {entry.type === 'sale' ? 'Penjualan' : 'Modal / Bahan'} &middot;{' '}
                          {formatDateShortIndo(entry.dateKey)}
                        </span>
                      </div>
                      <strong
                        className={[
                          'tabular text-sm',
                          entry.type === 'sale' ? 'text-[var(--sage)]' : 'text-[var(--danger)]'
                        ].join(' ')}
                      >
                        {entry.type === 'sale' ? '+' : '-'}
                        {formatRupiah(entry.amount)}
                      </strong>
                    </li>
                  ))}
                </ul>
              )}
            </PaperCard>
          </div>
        </div>
      ) : (
        /* ================= ARISAN & PATUNGAN ================= */
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button variant="primary" onClick={() => setArisanModalOpen(true)}>
              <Plus size={17} aria-hidden="true" />
              <span>Buat Kelompok Arisan / Patungan</span>
            </Button>
          </div>

          {arisanGroups.length === 0 ? (
            <EmptyState
              title="Belum ada kelompok arisan atau patungan"
              description="Kelola arisan keluarga, patungan qurban, atau iuran pengajian lengkap dengan ceklis setoran dan giliran."
              actionLabel="Buat Kelompok Pertama"
              onAction={() => setArisanModalOpen(true)}
            />
          ) : (
            arisanGroups.map((group) => {
              const stats = getArisanRoundStats(group);
              return (
                <PaperCard key={group.id}>
                  <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display m-0 text-[1.1rem] font-semibold">
                          {group.name}
                        </h2>
                        <StatusTag tone="safe" showIcon={false}>
                          {group.kind === 'arisan'
                            ? `Arisan \u00B7 Putaran ${group.currentRound}`
                            : 'Patungan'}
                        </StatusTag>
                      </div>
                      <span className="tabular mt-0.5 block text-xs text-[var(--ink-muted)]">
                        Iuran {formatRupiah(group.contributionAmount)}/orang &middot; Terkumpul{' '}
                        <strong>{formatRupiah(stats.collectedAmount)}</strong> dari{' '}
                        {formatRupiah(stats.targetAmount)} ({stats.paidCount}/{stats.totalMembers})
                      </span>
                      {group.currentWinnerName && (
                        <span className="mt-1 block text-xs font-semibold text-[var(--sage)]">
                          Penerima giliran putaran ini: {group.currentWinnerName}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {group.kind === 'arisan' && (
                        <Button variant="secondary" onClick={() => void handleNextRound(group)}>
                          Putaran Berikutnya
                        </Button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void db.arisanGroups.update(group.id, {
                            deletedAt: Date.now(),
                            updatedAt: Date.now()
                          })
                        }
                        aria-label={`Hapus kelompok ${group.name}`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                      >
                        <Trash size={17} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <ul className="ruled-list mb-3">
                    {group.members.map((m) => (
                      <li
                        key={m.id}
                        className="ruled-item flex flex-wrap items-center justify-between gap-2 py-2"
                      >
                        <label
                          htmlFor={`arisan-${group.id}-${m.id}`}
                          className="flex min-h-[44px] items-center gap-3"
                        >
                          <AnimatedCheck
                            id={`arisan-${group.id}-${m.id}`}
                            checked={m.paidCurrentRound}
                            onChange={(next) => void handleToggleMemberPaid(group, m.id, next)}
                          />
                          <span>
                            <span className="font-medium">{m.name}</span>
                            <span className="ml-2 text-xs text-[var(--ink-muted)]">
                              {m.paidCurrentRound ? 'Sudah setor' : 'Belum setor'}
                            </span>
                          </span>
                        </label>

                        {group.kind === 'arisan' && (
                          <div>
                            {m.hasWon ? (
                              <StatusTag tone="soon" showIcon={false}>
                                Sudah dapat
                              </StatusTag>
                            ) : (
                              <Button
                                variant="ghost"
                                onClick={() => void handleSetWinner(group, m.id)}
                              >
                                Tandai Giliran
                              </Button>
                            )}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      aria-label={`Tambah anggota ke ${group.name}`}
                      className={INPUT_CLASS}
                      value={newMemberMap[group.id] ?? ''}
                      onChange={(e) =>
                        setNewMemberMap((prev) => ({ ...prev, [group.id]: e.target.value }))
                      }
                      placeholder="Tambah nama anggota baru..."
                    />
                    <Button variant="secondary" onClick={() => void handleAddMember(group)}>
                      <UserPlus size={17} aria-hidden="true" />
                      <span>Tambah</span>
                    </Button>
                  </div>
                </PaperCard>
              );
            })
          )}
        </div>
      )}

      {/* Modals */}
      <ModalSheet
        open={entryModalOpen}
        onClose={() => setEntryModalOpen(false)}
        title="Catat Penjualan atau Modal Usaha"
      >
        <form onSubmit={handleAddEntry} noValidate>
          <FormField id="be-type" label="Jenis catatan">
            <select
              id="be-type"
              className={INPUT_CLASS}
              value={eType}
              onChange={(e) => setEType(e.target.value as BusinessEntryType)}
            >
              <option value="sale">Penjualan masuk</option>
              <option value="cost">Modal / beli bahan baku</option>
            </select>
          </FormField>
          <FormField id="be-title" label="Keterangan" error={eError}>
            <input
              id="be-title"
              type="text"
              className={INPUT_CLASS}
              value={eTitle}
              onChange={(e) => setETitle(e.target.value)}
              placeholder="Contoh: Beli tepung, mentega & kemasan"
            />
          </FormField>
          <FormField id="be-amt" label="Nominal (Rp)">
            <input
              id="be-amt"
              type="number"
              inputMode="numeric"
              min="1"
              className={INPUT_CLASS}
              value={eAmount}
              onChange={(e) => setEAmount(e.target.value)}
              placeholder="150000"
            />
          </FormField>
          <Button type="submit" fullWidth>
            Simpan ke Kas Usaha
          </Button>
        </form>
      </ModalSheet>

      <ModalSheet
        open={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        title="Catat Pesanan Pelanggan"
      >
        <form onSubmit={handleAddOrder} noValidate>
          <FormField id="bo-cust" label="Nama pelanggan" error={oError}>
            <input
              id="bo-cust"
              type="text"
              className={INPUT_CLASS}
              value={oCustomer}
              onChange={(e) => setOCustomer(e.target.value)}
              placeholder="Contoh: Ibu Nadia"
            />
          </FormField>
          <FormField id="bo-items" label="Detail pesanan">
            <input
              id="bo-items"
              type="text"
              className={INPUT_CLASS}
              value={oItems}
              onChange={(e) => setOItems(e.target.value)}
              placeholder="Contoh: 2 toples nastar + 1 box brownies"
            />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="bo-total" label="Total harga (Rp)">
              <input
                id="bo-total"
                type="number"
                inputMode="numeric"
                min="1"
                className={INPUT_CLASS}
                value={oTotal}
                onChange={(e) => setOTotal(e.target.value)}
                placeholder="220000"
              />
            </FormField>
            <FormField id="bo-paid" label="Sudah dibayar / DP (Rp)">
              <input
                id="bo-paid"
                type="number"
                inputMode="numeric"
                min="0"
                className={INPUT_CLASS}
                value={oPaid}
                onChange={(e) => setOPaid(e.target.value)}
              />
            </FormField>
          </div>
          <Button type="submit" fullWidth>
            Simpan Pesanan
          </Button>
        </form>
      </ModalSheet>

      <ModalSheet
        open={arisanModalOpen}
        onClose={() => setArisanModalOpen(false)}
        title="Buat Kelompok Arisan atau Patungan"
      >
        <form onSubmit={handleCreateArisan} noValidate>
          <FormField id="ar-name" label="Nama kelompok" error={aError}>
            <input
              id="ar-name"
              type="text"
              className={INPUT_CLASS}
              value={aName}
              onChange={(e) => setAName(e.target.value)}
              placeholder="Contoh: Patungan Qurban Keluarga / Arisan RT"
            />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="ar-kind" label="Jenis">
              <select
                id="ar-kind"
                className={INPUT_CLASS}
                value={aKind}
                onChange={(e) => setAKind(e.target.value as 'arisan' | 'patungan')}
              >
                <option value="arisan">Arisan bergilir</option>
                <option value="patungan">Patungan / iuran bersama</option>
              </select>
            </FormField>
            <FormField id="ar-amt" label="Nominal per orang (Rp)">
              <input
                id="ar-amt"
                type="number"
                inputMode="numeric"
                min="1"
                className={INPUT_CLASS}
                value={aAmount}
                onChange={(e) => setAAmount(e.target.value)}
                placeholder="200000"
              />
            </FormField>
          </div>
          <FormField
            id="ar-members"
            label="Daftar nama peserta (pisahkan dengan koma)"
          >
            <input
              id="ar-members"
              type="text"
              className={INPUT_CLASS}
              value={aMembersRaw}
              onChange={(e) => setAMembersRaw(e.target.value)}
              placeholder="Contoh: Aisyah, Rahma, Fatimah, Salma"
            />
          </FormField>
          <Button type="submit" fullWidth>
            Simpan Kelompok
          </Button>
        </form>
      </ModalSheet>
    </div>
  );
}
